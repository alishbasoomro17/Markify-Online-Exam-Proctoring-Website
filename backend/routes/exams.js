const express = require("express");
const ipaddr = require("ipaddr.js");
const { pool } = require("../db");
const { authenticate, requireTeacher } = require("../middleware/auth");
const { getRedis } = require("../redis");
const ExamSessionContext = require("../patterns/state/contextv2");
const router = express.Router();
router.use(express.json());

// ─── Helpers ──────────────────────────────────────────────────────────────────

// Returns all candidate client IPs from a request.
// Checks X-Forwarded-For (cloud/proxy) and the direct socket address (on-prem).
function extractClientIPs(req) {
  const ips = new Set();
  const normalize = (ip) => ip.replace(/^::ffff:/, "").trim();

  const direct = req.socket?.remoteAddress;
  if (direct) ips.add(normalize(direct));

  const forwarded = req.headers["x-forwarded-for"];
  if (forwarded) {
    forwarded.split(",").forEach((ip) => { const n = normalize(ip); if (n) ips.add(n); });
  }

  return [...ips];
}

function ipToInt(ip) {
  return ip.split(".").reduce((acc, o) => (acc * 256) + parseInt(o, 10), 0) >>> 0;
}

function isValidIPv4(ip) {
  return typeof ip === "string" &&
    /^(\d{1,3}\.){3}\d{1,3}$/.test(ip) &&
    ip.split(".").every((o) => parseInt(o, 10) <= 255);
}

// Returns true if any client IP matches any entry in allowedEntries.
// Each entry is either a CIDR string ("192.168.1.0/24") or a range object ({from, to}).
function isIPAllowed(req, allowedEntries) {
  const clientIPs = extractClientIPs(req);
  for (const raw of clientIPs) {
    for (const entry of allowedEntries) {
      // Range object {from, to}
      if (entry && typeof entry === "object" && entry.from && entry.to) {
        try {
          const c = ipToInt(raw);
          if (c >= ipToInt(entry.from) && c <= ipToInt(entry.to)) return true;
        } catch { /* skip */ }
        continue;
      }
      // CIDR string
      try {
        const parsed = ipaddr.parse(raw);
        const [rangeAddr, prefix] = ipaddr.parseCIDR(entry);
        if (parsed.kind() === rangeAddr.kind() && parsed.match(rangeAddr, prefix)) return true;
        // IPv4-mapped IPv6 (e.g. ::ffff:192.168.1.5) vs IPv4 CIDR
        if (parsed.kind() === "ipv6" && rangeAddr.kind() === "ipv4") {
          const v4 = parsed.toIPv4Address?.();
          if (v4 && v4.match(rangeAddr, prefix)) return true;
        }
      } catch { /* invalid CIDR — skip */ }
    }
  }
  return false;
}

function generateExamCode() {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let code = "MRK-";
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

// ─── Teacher Routes ───────────────────────────────────────────────────────────

// GET /api/exams — all exams for the logged-in teacher
router.get("/", authenticate, requireTeacher, async (req, res) => {
  try {
    const [exams] = await pool.query(
      `SELECT e.*,
         COUNT(DISTINCT eq.id) AS question_count,
         COUNT(DISTINCT s.id)  AS attempt_count
       FROM Exams e
       LEFT JOIN ExamQuestions eq ON eq.exam_id = e.id
       LEFT JOIN Submissions    s  ON s.exam_id  = e.id
       WHERE e.teacher_id = ?
       GROUP BY e.id
       ORDER BY e.created_at DESC`,
      [req.user.id]
    );
    res.json(exams);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/exams — create exam with inline questions
router.post("/", authenticate, requireTeacher, async (req, res) => {
  const {
    title, passcode, duration, pass_mark, proctoring_policy,
    allow_copy_paste, randomize_questions, questions,
    show_result_to_student, show_correct_answers, allowed_emails, allowed_ips,
  } = req.body;

  if (!title || !duration) return res.status(400).json({ error: "title and duration are required" });

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    let exam_code, attempts = 0;
    do {
      exam_code = generateExamCode();
      const [existing] = await conn.query("SELECT id FROM Exams WHERE exam_code = ?", [exam_code]);
      if (existing.length === 0) break;
    } while (++attempts < 10);

    const validIPs = Array.isArray(allowed_ips)
      ? allowed_ips.filter(entry => {
          if (entry && typeof entry === "object" && entry.from && entry.to)
            return isValidIPv4(entry.from) && isValidIPv4(entry.to) && ipToInt(entry.from) <= ipToInt(entry.to);
          try { ipaddr.parseCIDR(entry); return true; } catch { return false; }
        })
      : [];

    const [examResult] = await conn.query(
      `INSERT INTO Exams
         (exam_code, teacher_id, title, passcode, duration, pass_mark,
          proctoring_policy, allow_copy_paste, randomize_questions,
          show_result_to_student, show_correct_answers, allowed_emails, allowed_ips)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        exam_code, req.user.id, title, passcode || null, duration,
        pass_mark || 50, proctoring_policy || "moderate",
        allow_copy_paste ? 1 : 0, randomize_questions ? 1 : 0,
        show_result_to_student !== false ? 1 : 0,
        show_correct_answers !== false ? 1 : 0,
        Array.isArray(allowed_emails) && allowed_emails.length > 0
          ? JSON.stringify(allowed_emails.map(e => e.trim().toLowerCase()))
          : null,
        validIPs.length > 0 ? JSON.stringify(validIPs) : null,
      ]
    );
    const examId = examResult.insertId;

    if (questions?.length > 0) {
      for (let i = 0; i < questions.length; i++) {
        const q = questions[i];
        await conn.query(
          `INSERT INTO ExamQuestions
             (exam_id, question_id, question_text, question_type, options,
              correct_answer, marks, category, order_index)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            examId, q.question_id || null, q.question_text, q.question_type,
            q.options ? JSON.stringify(q.options) : null,
            q.correct_answer || null, q.marks || 1,
            q.category || "General", i,
          ]
        );
      }
    }

    await conn.commit();
    res.status(201).json({ message: "Exam created!", examId, exam_code, passcode: passcode || null });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

// GET /api/exams/:id — full exam details (teacher only, includes correct answers)
router.get("/:id", authenticate, requireTeacher, async (req, res) => {
  try {
    const [exams] = await pool.query(
      "SELECT * FROM Exams WHERE id = ? AND teacher_id = ?",
      [req.params.id, req.user.id]
    );
    if (exams.length === 0) return res.status(404).json({ error: "Exam not found" });

    const [questions] = await pool.query(
      "SELECT * FROM ExamQuestions WHERE exam_id = ? ORDER BY order_index",
      [req.params.id]
    );
    res.json({ ...exams[0], questions });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/exams/:id — update exam metadata
router.put("/:id", authenticate, requireTeacher, async (req, res) => {
  const { title, passcode, duration, pass_mark, proctoring_policy,
    allow_copy_paste, randomize_questions, is_active, allowed_ips } = req.body;
  try {
    const [check] = await pool.query(
      "SELECT id FROM Exams WHERE id = ? AND teacher_id = ?",
      [req.params.id, req.user.id]
    );
    if (check.length === 0) return res.status(404).json({ error: "Exam not found" });

    const validIPs = Array.isArray(allowed_ips)
      ? allowed_ips.filter(entry => {
          if (entry && typeof entry === "object" && entry.from && entry.to)
            return isValidIPv4(entry.from) && isValidIPv4(entry.to) && ipToInt(entry.from) <= ipToInt(entry.to);
          try { ipaddr.parseCIDR(entry); return true; } catch { return false; }
        })
      : [];

    await pool.query(
      `UPDATE Exams
       SET title=?, passcode=?, duration=?, pass_mark=?,
           proctoring_policy=?, allow_copy_paste=?, randomize_questions=?, is_active=?,
           allowed_ips=?
       WHERE id = ?`,
      [
        title, passcode || null, duration, pass_mark || 50,
        proctoring_policy || "moderate",
        allow_copy_paste ? 1 : 0, randomize_questions ? 1 : 0,
        is_active !== undefined ? (is_active ? 1 : 0) : 1,
        validIPs.length > 0 ? JSON.stringify(validIPs) : null,
        req.params.id,
      ]
    );
    res.json({ message: "Exam updated successfully!" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/exams/:id
router.delete("/:id", authenticate, requireTeacher, async (req, res) => {
  try {
    const [check] = await pool.query(
      "SELECT id FROM Exams WHERE id = ? AND teacher_id = ?",
      [req.params.id, req.user.id]
    );
    if (check.length === 0) return res.status(404).json({ error: "Exam not found" });

    await pool.query("DELETE FROM Exams WHERE id = ?", [req.params.id]);
    res.json({ message: "Exam deleted successfully!" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/exams/:id/results — submissions dashboard (teacher)
router.get("/:id/results", authenticate, requireTeacher, async (req, res) => {
  try {
    const [check] = await pool.query(
      "SELECT id FROM Exams WHERE id = ? AND teacher_id = ?",
      [req.params.id, req.user.id]
    );
    if (check.length === 0) return res.status(404).json({ error: "Exam not found" });

    const [submissions] = await pool.query(
      `SELECT s.id, s.student_roll, s.total_marks, s.score, s.percentage,
              s.passed, s.violations_count, s.submission_type,
              s.time_taken, s.answers_json, s.submitted_at,
              u.name AS student_name, u.email AS student_email
       FROM Submissions s
       JOIN Users u ON u.id = s.student_id
       WHERE s.exam_id = ?
       ORDER BY s.submitted_at DESC`,
      [req.params.id]
    );

    // Parse answers_json and attach violation detail logs for each submission
    for (const sub of submissions) {
      // Parse the stored audit so the frontend receives an array, not a string
      sub.answers_json = sub.answers_json ? JSON.parse(sub.answers_json) : [];

      const [vLogs] = await pool.query(
        "SELECT violation_type, details, occurred_at FROM ViolationLogs WHERE submission_id = ?",
        [sub.id]
      );
      sub.violations = vLogs;
    }

    res.json(submissions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── Student Routes ────────────────────────────────────────────────────────────

/**
 * POST /api/exams/verify
 * Verify exam code + passcode. Returns exam metadata and questions (no correct answers).
 * Also checks if the student has already submitted via Redis.
 */
router.post("/verify", authenticate, async (req, res) => {
  const { exam_code, passcode } = req.body;
  if (!exam_code) return res.status(400).json({ error: "exam_code is required" });

  try {
    const [exams] = await pool.query(
      "SELECT * FROM Exams WHERE exam_code = ? AND is_active = 1",
      [exam_code.toUpperCase()]
    );
    if (exams.length === 0) return res.status(404).json({ error: "Exam not found or inactive" });

    const exam = exams[0];

    if (exam.passcode && exam.passcode !== passcode) {
      return res.status(403).json({ error: "Incorrect exam password" });
    }

    // ── Email allowlist check ─────────────────────────────────────────────────
    if (exam.allowed_emails) {
      const allowed = typeof exam.allowed_emails === "string"
        ? JSON.parse(exam.allowed_emails)
        : exam.allowed_emails;
      if (Array.isArray(allowed) && allowed.length > 0) {
        const studentEmail = req.user.email.trim().toLowerCase();
        if (!allowed.includes(studentEmail)) {
          return res.status(403).json({
            error: "not_allowed",
            message: "Your email is not on the allowed list for this exam. Contact your instructor.",
          });
        }
      }
    }

    // ── IP allowlist check ────────────────────────────────────────────────────
    console.log(`[IP CHECK] exam.allowed_ips =`, exam.allowed_ips);
    console.log(`[IP CHECK] client IPs =`, extractClientIPs(req));
    if (exam.allowed_ips) {
      const allowedCidrs = typeof exam.allowed_ips === "string"
        ? JSON.parse(exam.allowed_ips)
        : exam.allowed_ips;
      if (Array.isArray(allowedCidrs) && allowedCidrs.length > 0) {
        if (!isIPAllowed(req, allowedCidrs)) {
          return res.status(403).json({
            error: "ip_not_allowed",
            message: "You are not accessing from an allowed location. Please use the designated exam network.",
          });
        }
      }
    }

    // ── State check: has this student already submitted? ──────────────────────
    const ctx = new ExamSessionContext(getRedis(), exam.id, req.user.email, exam.duration);
    await ctx.load();

    if (ctx.getStateName() === "SubmittedState") {
      return res.status(409).json({
        error: "already_submitted",
        message: "You have already completed this exam and cannot retake it.",
      });
    }

    // Strip correct answers before sending to student
    const [rawQuestions] = await pool.query(
      "SELECT * FROM ExamQuestions WHERE exam_id = ? ORDER BY order_index",
      [exam.id]
    );
    let questions = rawQuestions.map(({ correct_answer, ...q }) => q);

    if (exam.randomize_questions) {
      for (let i = questions.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [questions[i], questions[j]] = [questions[j], questions[i]];
      }
    }

    res.json({
      exam: {
        id: exam.id,
        exam_code: exam.exam_code,
        title: exam.title,
        duration: Number(exam.duration),
        pass_mark: exam.pass_mark,
        proctoring_policy: exam.proctoring_policy,
        allow_copy_paste: exam.allow_copy_paste,
        randomize_questions: exam.randomize_questions,
        show_result_to_student: exam.show_result_to_student !== 0,
        show_correct_answers:   exam.show_correct_answers   !== 0,
      },
      questions,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/exams/:id/attempt
 *
 * State machine behaviour:
 *   IdleState       → creates new session in Redis, returns { status: "started",     resumed: false }
 *   InProgressState → returns same session,          returns { status: "in_progress", resumed: true  }
 *   SubmittedState  → 409 already_submitted
 */
router.post("/:id/attempt", authenticate, async (req, res) => {
  const examId = req.params.id;

  try {
    const [exams] = await pool.query("SELECT duration FROM Exams WHERE id = ?", [examId]);
    if (exams.length === 0) return res.status(404).json({ error: "Exam not found" });

    const ctx = new ExamSessionContext(getRedis(), examId, req.user.email, exams[0].duration);

    // Delegate entirely to the state machine
    const result = await ctx.startExam();

    console.log(`[ATTEMPT] ${ctx.getStateName()} → student: ${req.user.email} exam: ${examId} resumed: ${result.resumed}`);
    res.json(result);
  } catch (err) {
    if (err.code === "already_submitted") {
      return res.status(409).json({ error: "already_submitted", message: err.message });
    }
    console.error("[ATTEMPT] Error:", err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;