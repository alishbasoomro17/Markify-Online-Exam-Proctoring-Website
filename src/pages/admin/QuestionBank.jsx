import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { questionsAPI } from "../../services/api";
import { useToast } from "../../context/ToastContext";
import {
  FiPlus, FiTrash2, FiEdit3, FiChevronLeft, FiList, FiCheckCircle,
  FiAlignLeft, FiSave, FiX, FiTag
} from "react-icons/fi";

const EMPTY_FORM = {
  question_text: "",
  question_type: "mcq",
  options: ["", "", "", ""],
  correct_answer: "",
  marks: 1,
  category: "General",
};

export default function QuestionBank() {
  const nav = useNavigate();
  const { show: toast } = useToast();
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const loadQuestions = async () => {
    try {
      const res = await questionsAPI.getAll();
      setQuestions(res.data);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to load questions");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadQuestions(); }, []);

  const handleFormChange = (field, value) => setForm({ ...form, [field]: value });

  const handleOptionChange = (idx, value) => {
    const opts = [...form.options];
    opts[idx] = value;
    setForm({ ...form, options: opts });
  };

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setShowForm(true);
  };

  const openEdit = (q) => {
    setForm({
      question_text: q.question_text,
      question_type: q.question_type,
      options: q.options || ["", "", "", ""],
      correct_answer: q.correct_answer || "",
      marks: q.marks || 1,
      category: q.category || "General",
    });
    setEditingId(q.id);
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!form.question_text.trim()) { toast("Question text is required.", "warning"); return; }
    if (form.question_type === "mcq" && !form.correct_answer) { toast("Select the correct answer.", "warning"); return; }

    const payload = {
      question_text: form.question_text,
      question_type: form.question_type,
      options: form.question_type !== "paragraph" ? form.options : [],
      correct_answer: form.question_type === "paragraph" ? null : form.correct_answer,
      marks: Number(form.marks) || 1,
      category: form.category || "General",
    };

    try {
      if (editingId) {
        await questionsAPI.update(editingId, payload);
      } else {
        await questionsAPI.create(payload);
      }
      setShowForm(false);
      loadQuestions();
      toast(editingId ? "Question updated." : "Question added to bank.", "success");
    } catch (err) {
      toast(err.response?.data?.error || "Failed to save question", "error");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this question from your bank?")) return;
    try {
      await questionsAPI.remove(id);
      setQuestions(questions.filter((q) => q.id !== id));
      toast("Question deleted.", "success");
    } catch (err) {
      toast(err.response?.data?.error || "Failed to delete question", "error");
    }
  };

  const typeIcon = { mcq: <FiList />, true_false: <FiCheckCircle />, paragraph: <FiAlignLeft /> };
  const typeLabel = { mcq: "MCQ", true_false: "True / False", paragraph: "Paragraph" };

  return (
    <div style={wrapper}>
      <header style={header}>
        <div style={headerLeft}>
          <button onClick={() => nav("/admin/dashboard")} style={backBtn}>
            <FiChevronLeft /> Dashboard
          </button>
          <div style={divider} />
          <h2 style={title}>Question Bank</h2>
          <span style={countBadge}>{questions.length} questions</span>
        </div>
        <button onClick={openCreate} style={addBtn}><FiPlus /> New Question</button>
      </header>

      {error && <div style={errorBox}>{error}</div>}

      {/* Question Form Modal */}
      {showForm && (
        <div style={modalOverlay}>
          <div style={modalCard}>
            <div style={modalHeader}>
              <h3 style={{ margin: 0 }}>{editingId ? "Edit Question" : "Add to Bank"}</h3>
              <button onClick={() => setShowForm(false)} style={closeBtn}><FiX /></button>
            </div>

            {/* Type Selector */}
            <div style={typeRow}>
              {["mcq", "true_false", "paragraph"].map((t) => (
                <button
                  key={t}
                  onClick={() => handleFormChange("question_type", t)}
                  style={typeBtn(form.question_type === t)}
                >
                  {typeIcon[t]} {typeLabel[t]}
                </button>
              ))}
            </div>

            <div style={formGroup}>
              <label style={label}>Question Text</label>
              <textarea
                style={textarea}
                value={form.question_text}
                onChange={(e) => handleFormChange("question_text", e.target.value)}
                placeholder="Enter question..."
                rows={3}
              />
            </div>

            <div style={twoCol}>
              <div style={formGroup}>
                <label style={label}><FiTag size={11} /> Category</label>
                <input
                  style={input}
                  value={form.category}
                  onChange={(e) => handleFormChange("category", e.target.value)}
                  placeholder="e.g. Math"
                />
              </div>
              <div style={formGroup}>
                <label style={label}>Marks</label>
                <input
                  type="number"
                  style={input}
                  value={form.marks}
                  onChange={(e) => handleFormChange("marks", e.target.value)}
                  min={1}
                />
              </div>
            </div>

            {form.question_type === "mcq" && (
              <div style={formGroup}>
                <label style={label}>Options (select correct)</label>
                <div style={optionsGrid}>
                  {form.options.map((opt, i) => (
                    <div key={i} style={optRow}>
                      <input
                        type="radio"
                        name="correct"
                        checked={form.correct_answer === opt && opt !== ""}
                        onChange={() => handleFormChange("correct_answer", opt)}
                        style={{ accentColor: "#1e40af" }}
                      />
                      <input
                        style={{ ...input, flex: 1 }}
                        value={opt}
                        onChange={(e) => handleOptionChange(i, e.target.value)}
                        placeholder={`Option ${i + 1}`}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {form.question_type === "true_false" && (
              <div style={formGroup}>
                <label style={label}>Correct Answer</label>
                <div style={tfRow}>
                  {["True", "False"].map((v) => (
                    <label key={v} style={tfOption(form.correct_answer === v)}>
                      <input
                        type="radio"
                        name="tf"
                        checked={form.correct_answer === v}
                        onChange={() => handleFormChange("correct_answer", v)}
                      />
                      {v}
                    </label>
                  ))}
                </div>
              </div>
            )}

            <button onClick={handleSave} style={saveBtn}>
              <FiSave /> {editingId ? "Update Question" : "Save to Bank"}
            </button>
          </div>
        </div>
      )}

      {/* Questions List */}
      <div style={content}>
        {loading ? (
          <p style={empty}>Loading your question bank...</p>
        ) : questions.length === 0 ? (
          <div style={emptyState}>
            <p style={emptyTitle}>Your question bank is empty.</p>
            <p style={emptySub}>Add reusable questions here to quickly build exams.</p>
            <div style={{ display: "flex", justifyContent: "center" }}>
              <button onClick={openCreate} style={addBtn}>
                <FiPlus /> Add First Question
              </button>
            </div>
          </div>
        ) : (
          <div style={qList}>
            {questions.map((q, idx) => (
              <div key={q.id} style={qCard}>
                <div style={qCardTop}>
                  <div style={qMeta}>
                    <span style={qNum}>{String(idx + 1).padStart(2, "0")}</span>
                    <span style={typePill(q.question_type)}>
                      {typeIcon[q.question_type]} {typeLabel[q.question_type]}
                    </span>
                    <span style={catPill}>{q.category}</span>
                    <span style={marksPill}>{q.marks} pt{q.marks !== 1 ? "s" : ""}</span>
                  </div>
                  <div style={qActions}>
                    <button onClick={() => openEdit(q)} style={editBtn}><FiEdit3 /></button>
                    <button onClick={() => handleDelete(q.id)} style={deleteBtn}><FiTrash2 /></button>
                  </div>
                </div>
                <p style={qText}>{q.question_text}</p>
                {q.question_type !== "paragraph" && q.options && (
                  <div style={optPreview}>
                    {(Array.isArray(q.options) ? q.options : JSON.parse(q.options || "[]")).map((o, i) => (
                      <span key={i} style={optChip(o === q.correct_answer)}>{o}</span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────
const wrapper = { minHeight: "100vh", background: "#f8fafc", fontFamily: "Inter, sans-serif" };
const header = { display: "flex", justifyContent: "space-between", alignItems: "center", background: "#fff", padding: "0 40px", height: "72px", borderBottom: "1px solid #e2e8f0", position: "sticky", top: 0, zIndex: 10 };
const headerLeft = { display: "flex", alignItems: "center", gap: "20px" };
const backBtn = { background: "none", border: "none", color: "#64748b", cursor: "pointer", display: "flex", alignItems: "center", gap: "6px", fontWeight: "600", fontSize: "0.9rem" };
const divider = { height: "28px", width: "1px", background: "#e2e8f0" };
const title = { margin: 0, fontSize: "1.1rem", fontWeight: "800", color: "#0f172a" };
const countBadge = { background: "#e2e8f0", color: "#475569", padding: "2px 10px", borderRadius: "20px", fontSize: "0.75rem", fontWeight: "700" };
const addBtn = { background: "#1e40af", color: "#fff", border: "none", padding: "10px 20px", borderRadius: "10px", fontWeight: "700", cursor: "pointer", display: "flex", alignItems: "center", gap: "8px", fontSize: "0.85rem" };
const errorBox = { background: "#fef2f2", border: "1px solid #fecaca", color: "#dc2626", padding: "12px 40px", fontSize: "0.85rem" };
const content = { maxWidth: "900px", margin: "40px auto", padding: "0 20px" };
const empty = { textAlign: "center", color: "#94a3b8", padding: "60px" };
const emptyState = { textAlign: "center", padding: "80px 20px" };
const emptyTitle = { fontSize: "1.1rem", fontWeight: "700", color: "#1e293b", margin: "0 0 8px" };
const emptySub = { color: "#64748b", marginBottom: "24px", fontSize: "0.9rem" };
const qList = { display: "flex", flexDirection: "column", gap: "16px" };
const qCard = { background: "#fff", borderRadius: "16px", border: "1px solid #e2e8f0", padding: "24px", boxShadow: "0 1px 3px rgba(0,0,0,0.04)" };
const qCardTop = { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" };
const qMeta = { display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" };
const qNum = { fontWeight: "900", color: "#cbd5e1", fontSize: "1.2rem", fontFamily: "monospace" };
const typePill = (t) => ({ background: t === "mcq" ? "#eff6ff" : t === "true_false" ? "#f0fdf4" : "#fef9c3", color: t === "mcq" ? "#1e40af" : t === "true_false" ? "#16a34a" : "#a16207", padding: "3px 10px", borderRadius: "20px", fontSize: "0.7rem", fontWeight: "800", display: "flex", alignItems: "center", gap: "4px" });
const catPill = { background: "#f1f5f9", color: "#475569", padding: "3px 10px", borderRadius: "20px", fontSize: "0.7rem", fontWeight: "700" };
const marksPill = { background: "#f8fafc", color: "#94a3b8", padding: "3px 10px", borderRadius: "20px", fontSize: "0.7rem", fontWeight: "700", border: "1px solid #e2e8f0" };
const qActions = { display: "flex", gap: "8px" };
const editBtn = { background: "#f1f5f9", border: "none", color: "#475569", cursor: "pointer", padding: "6px 10px", borderRadius: "8px" };
const deleteBtn = { background: "#fef2f2", border: "none", color: "#ef4444", cursor: "pointer", padding: "6px 10px", borderRadius: "8px" };
const qText = { fontSize: "1rem", fontWeight: "600", color: "#1e293b", margin: "0 0 14px", lineHeight: "1.5" };
const optPreview = { display: "flex", flexWrap: "wrap", gap: "8px" };
const optChip = (correct) => ({ padding: "5px 14px", borderRadius: "20px", fontSize: "0.8rem", fontWeight: "600", background: correct ? "#dcfce7" : "#f8fafc", color: correct ? "#16a34a" : "#475569", border: correct ? "1px solid #bbf7d0" : "1px solid #e2e8f0" });

// Modal styles
const modalOverlay = { position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 };
const modalCard = { background: "#fff", borderRadius: "24px", padding: "36px", width: "90%", maxWidth: "580px", maxHeight: "90vh", overflowY: "auto" };
const modalHeader = { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" };
const closeBtn = { background: "none", border: "none", cursor: "pointer", color: "#94a3b8", fontSize: "1.2rem", padding: "4px" };
const typeRow = { display: "flex", gap: "10px", marginBottom: "24px" };
const typeBtn = (active) => ({ flex: 1, padding: "10px", borderRadius: "10px", border: active ? "2px solid #1e40af" : "1px solid #e2e8f0", background: active ? "#eff6ff" : "#fff", color: active ? "#1e40af" : "#64748b", fontWeight: "700", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", fontSize: "0.8rem" });
const formGroup = { marginBottom: "20px" };
const label = { display: "block", fontSize: "0.7rem", fontWeight: "800", color: "#64748b", textTransform: "uppercase", marginBottom: "8px", display: "flex", alignItems: "center", gap: "5px" };
const input = { width: "100%", padding: "10px 12px", borderRadius: "10px", border: "1px solid #e2e8f0", fontSize: "0.9rem", boxSizing: "border-box", outline: "none" };
const textarea = { ...input, resize: "vertical", fontFamily: "inherit" };
const twoCol = { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" };
const optionsGrid = { display: "flex", flexDirection: "column", gap: "10px" };
const optRow = { display: "flex", alignItems: "center", gap: "10px" };
const tfRow = { display: "flex", gap: "16px" };
const tfOption = (active) => ({ display: "flex", alignItems: "center", gap: "8px", padding: "10px 20px", borderRadius: "10px", border: active ? "2px solid #1e40af" : "1px solid #e2e8f0", background: active ? "#eff6ff" : "#fff", cursor: "pointer", fontWeight: "700", color: active ? "#1e40af" : "#475569" });
const saveBtn = { width: "100%", padding: "14px", background: "#1e40af", color: "#fff", border: "none", borderRadius: "12px", fontWeight: "700", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", fontSize: "0.95rem" };
