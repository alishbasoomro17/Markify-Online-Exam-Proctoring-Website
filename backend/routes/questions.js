const express = require("express");
const { pool } = require("../db");
const { authenticate, requireTeacher } = require("../middleware/auth");
const router = express.Router();
router.use(express.json());

// ✅ Get teacher's question bank
router.get("/", authenticate, requireTeacher, async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT * FROM Questions WHERE teacher_id = ? ORDER BY created_at DESC",
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ✅ Create a question in the bank
router.post("/", authenticate, requireTeacher, async (req, res) => {
  const { question_text, question_type, options, correct_answer, marks, category } = req.body;

  if (!question_text || !question_type) {
    return res.status(400).json({ error: "question_text and question_type are required" });
  }

  try {
    const [result] = await pool.query(
      `INSERT INTO Questions (teacher_id, question_text, question_type, options, correct_answer, marks, category)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        question_text,
        question_type,
        options ? JSON.stringify(options) : null,
        correct_answer || null,
        marks || 1,
        category || "General",
      ]
    );
    const [newQ] = await pool.query("SELECT * FROM Questions WHERE id = ?", [result.insertId]);
    res.status(201).json(newQ[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ✅ Update a question
router.put("/:id", authenticate, requireTeacher, async (req, res) => {
  const { id } = req.params;
  const { question_text, question_type, options, correct_answer, marks, category } = req.body;

  try {
    // Ensure the question belongs to this teacher
    const [check] = await pool.query(
      "SELECT id FROM Questions WHERE id = ? AND teacher_id = ?",
      [id, req.user.id]
    );
    if (check.length === 0) return res.status(404).json({ error: "Question not found" });

    await pool.query(
      `UPDATE Questions SET question_text=?, question_type=?, options=?, correct_answer=?, marks=?, category=?
       WHERE id = ?`,
      [
        question_text,
        question_type,
        options ? JSON.stringify(options) : null,
        correct_answer || null,
        marks || 1,
        category || "General",
        id,
      ]
    );
    res.json({ message: "Question updated successfully!" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ✅ Delete a question
router.delete("/:id", authenticate, requireTeacher, async (req, res) => {
  const { id } = req.params;
  try {
    const [check] = await pool.query(
      "SELECT id FROM Questions WHERE id = ? AND teacher_id = ?",
      [id, req.user.id]
    );
    if (check.length === 0) return res.status(404).json({ error: "Question not found" });

    await pool.query("DELETE FROM Questions WHERE id = ?", [id]);
    res.json({ message: "Question deleted successfully!" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
