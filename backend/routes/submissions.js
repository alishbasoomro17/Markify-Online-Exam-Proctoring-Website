const express = require("express");
const { pool } = require("../db");
const { authenticate } = require("../middleware/auth");
const { getRedis } = require("../redis");
const ExamSessionContext = require("../patterns/state/contextv2");
const router = express.Router();
router.use(express.json());

/**
 * POST /api/submissions
 *
 * Flow:
 *  1. Load the state machine for this student + exam.
 *  2. If already SubmittedState → 409 (duplicate submit guard).
 *  3. Grade answers, persist Submission + ViolationLogs.
 *  4. Call ctx.submitExam() → transitions Redis key to "submitted".
 */
router.post("/", authenticate, async (req, res) => {
  console.log(`[SUBMIT] Attempting submission for student: ${req.user.email}`);
  const {
    examId, studentRoll, answers = [],
    violations = [], submissionType = "manual",
    timeTaken = 0,
  } = req.body;
console.log("req body",req.body.violations);
  if (!examId) return res.status(400).json({ error: "examId is required" });

  try {
    // ── 1. Fetch exam + duration for context ──────────────────────────────────
    const [exams] = await pool.query(
      "SELECT id, duration, pass_mark, show_result_to_student, show_correct_answers FROM Exams WHERE id = ?",
      [examId]
    );
    if (exams.length === 0) return res.status(404).json({ error: "Exam not found" });
    const exam = exams[0];

    // ── 2. State machine guard ─────────────────────────────────────────────────
    const ctx = new ExamSessionContext(getRedis(), examId, req.user.email, exam.duration);
    await ctx.load();

    if (ctx.getStateName() === "SubmittedState") {
      return res.status(409).json({
        error: "already_submitted",
        message: "This exam has already been submitted.",
      });
    }

    // ── 3. Fetch exam questions (with correct answers) ────────────────────────
    const [questions] = await pool.query(
      "SELECT * FROM ExamQuestions WHERE exam_id = ? ORDER BY order_index",
      [examId]
    );

    // ── 4. Grade ──────────────────────────────────────────────────────────────
    let totalMarks = 0;
    let earnedMarks = 0;
    const auditRows = [];

    for (const q of questions) {
      const submission = answers.find((a) => a.examQuestionId === q.id);
      const userAnswer = submission?.answerText || null;

      totalMarks += q.marks || 1;
      const isParagraph = q.question_type === "paragraph";
      let isCorrect = null;
      let needsManualGrading = false;

      if (isParagraph) {
        needsManualGrading = true;
      } else if (userAnswer && q.correct_answer) {
        isCorrect =
          userAnswer.trim().toLowerCase() === q.correct_answer.trim().toLowerCase();
        if (isCorrect) earnedMarks += q.marks || 1;
      }

      auditRows.push({
        question: q.question_text,
        userAnswer,
        correctAnswer: isParagraph ? null : q.correct_answer,
        isCorrect,
        needsManualGrading,
        marksObtained: isCorrect ? (q.marks || 1) : 0,
        totalMarks: q.marks || 1,
      });
    }

    const percentage =
      totalMarks > 0 ? Math.round((earnedMarks / totalMarks) * 100) : 0;
    const passed = percentage >= (exam.pass_mark || 50);

    // ── 5. Persist to DB ──────────────────────────────────────────────────────
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      // NOTE: answers_json stores the graded audit so teachers can review it.
      // If your Submissions table doesn't yet have this column, run:
      //   ALTER TABLE Submissions ADD COLUMN answers_json LONGTEXT NULL;
      const [submissionResult] = await conn.query(
        `INSERT INTO Submissions
           (exam_id, student_id, student_roll, total_marks, score,
            percentage, passed, violations_count, submission_type,
            time_taken, answers_json, submitted_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
        [
          examId,
          req.user.id,
          studentRoll || null,
          totalMarks,
          earnedMarks,              // → score column
          percentage,
          passed ? 1 : 0,
          violations.length,        // → violations_count column
          submissionType,
          timeTaken,
          JSON.stringify(auditRows), // → answers_json column
        ]
      );
      const submissionId = submissionResult.insertId;

      // Detailed violation logs (kept for per-event detail)
      if (violations.length > 0) {
        for (const v of violations) {
          await conn.query(
            "INSERT INTO ViolationLogs (submission_id, violation_type, details) VALUES (?, ?, ?)",
            [submissionId, v.violationType, v.details || null]
          );
        }
      }

      await conn.commit();

      // ── 6. Transition state → SubmittedState ──────────────────────────────
      await ctx.submitExam();

      console.log(
        `[SUBMIT] student: ${req.user.email} exam: ${examId} ` +
        `score: ${percentage}% passed: ${passed} violations: ${violations.length}`
      );

      res.json({
        submissionId,
        percentage,
        passed,
        audit: auditRows,
        showResultToStudent: exam.show_result_to_student !== 0,
        showCorrectAnswers:  exam.show_correct_answers  !== 0,
      });
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  } catch (err) {
    if (err.code === "already_submitted") {
      return res
        .status(409)
        .json({ error: "already_submitted", message: err.message });
    }
    console.error("[SUBMIT] Error:", err);
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/submissions/:id
 * Returns a single submission (teacher use — for results page).
 */
router.get("/:id", authenticate, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT s.*, u.name AS student_name, u.email AS student_email
       FROM Submissions s
       JOIN Users u ON u.id = s.student_id
       WHERE s.id = ?`,
      [req.params.id]
    );
    if (rows.length === 0)
      return res.status(404).json({ error: "Submission not found" });

    const sub = rows[0];
    // Parse stored audit back to array
    sub.answers_json = sub.answers_json ? JSON.parse(sub.answers_json) : [];

    const [vLogs] = await pool.query(
      "SELECT violation_type, details, occurred_at FROM ViolationLogs WHERE submission_id = ?",
      [sub.id]
    );
    sub.violations = vLogs;

    res.json(sub);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/submissions/student/me
 * Returns all submissions for the currently authenticated student.
 */
router.get("/student/me", authenticate, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT s.id, s.exam_id, s.score, s.total_marks, s.percentage,
              s.passed, s.submission_type, s.time_taken, s.submitted_at,
              e.title AS exam_title
       FROM Submissions s
       JOIN Exams e ON e.id = s.exam_id
       WHERE s.student_id = ?
       ORDER BY s.submitted_at DESC`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;