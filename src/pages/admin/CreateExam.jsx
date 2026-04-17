import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { examsAPI, questionsAPI } from "../../services/api";
import { useToast } from "../../context/ToastContext";
import {
  FiShield, FiTrash2, FiList, FiSave, FiLock, FiClock,
  FiChevronLeft, FiCheckCircle, FiShuffle, FiTag, FiCopy,
  FiImage, FiZap, FiCamera, FiDatabase, FiPlus, FiX, FiMail, FiUpload
} from "react-icons/fi";
import * as XLSX from "xlsx";

export default function CreateExam() {
  const nav = useNavigate();
  const logoInputRef = useRef(null);
  const emailFileRef = useRef(null);
  const { show: toast } = useToast();

  // Core state
  const [examName, setExamName] = useState("");
  const [logo, setLogo] = useState(null);
  const [questions, setQuestions] = useState([
    { id: Date.now(), type: "mcq", text: "", category: "General", options: ["", "", "", ""], correct: 0 }
  ]);

  // Settings
  const [settings, setSettings] = useState({
    selectedPolicy: "moderate",
    passMark: 50,
    timer: 60,
    password: "",
    isRandomized: false,
    restrictCopyPaste: true,
    showResultToStudent: true,
    showCorrectAnswers: true,
  });

  // Allowed emails
  const [allowedEmails, setAllowedEmails] = useState([]);
  const [emailInput, setEmailInput] = useState("");

  const addEmail = () => {
    const trimmed = emailInput.trim().toLowerCase();
    if (!trimmed || !trimmed.includes("@")) return;
    if (allowedEmails.includes(trimmed)) { setEmailInput(""); return; }
    setAllowedEmails([...allowedEmails, trimmed]);
    setEmailInput("");
  };
  const removeEmail = (email) => setAllowedEmails(allowedEmails.filter(e => e !== email));

  const handleEmailFileImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = ""; // reset so same file can be re-imported

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const workbook = XLSX.read(evt.target.result, { type: "array" });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        // Flatten every cell value from every row/column into one list
        const rows = XLSX.utils.sheet_to_json(sheet, { header: 1 });
        const extracted = rows
          .flat()
          .map((v) => String(v ?? "").trim().toLowerCase())
          .filter((v) => v.includes("@"));

        if (extracted.length === 0) {
          toast("No valid email addresses found in the file.", "error");
          return;
        }

        setAllowedEmails((prev) => {
          const merged = [...new Set([...prev, ...extracted])];
          toast(`Added ${merged.length - prev.length} new email(s) from file.`, "success");
          return merged;
        });
      } catch {
        toast("Failed to read file. Please use a valid .xlsx or .csv file.", "error");
      }
    };
    reader.readAsArrayBuffer(file);
  };

  // Publish state
  const [isPublished, setIsPublished] = useState(false);
  const [publishedExam, setPublishedExam] = useState(null);
  const [publishing, setPublishing] = useState(false);

  // Question bank picker
  const [bankQuestions, setBankQuestions] = useState([]);
  const [showBankPicker, setShowBankPicker] = useState(false);
  const [loadingBank, setLoadingBank] = useState(false);

  const updateSetting = (field, value) => setSettings({ ...settings, [field]: value });

  const handleLogoUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setLogo(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const addQuestion = (type) => {
    const newQ = {
      id: Date.now() + Math.random(),
      type,
      text: "",
      category: "General",
      options: type === "mcq" ? ["", "", "", ""] : type === "tf" ? ["True", "False"] : [],
      correct: type === "paragraph" ? "" : 0,
    };
    setQuestions([...questions, newQ]);
  };

  const openBankPicker = async () => {
    setShowBankPicker(true);
    setLoadingBank(true);
    try {
      const res = await questionsAPI.getAll();
      setBankQuestions(res.data);
    } catch {
      toast("Failed to load question bank.", "error");
    } finally {
      setLoadingBank(false);
    }
  };

  const addFromBank = (bq) => {
    const opts = Array.isArray(bq.options)
      ? bq.options
      : JSON.parse(bq.options || "[]");
    const newQ = {
      id: Date.now() + Math.random(),
      bankQuestionId: bq.id,
      type: bq.question_type === "true_false" ? "tf" : bq.question_type,
      text: bq.question_text,
      category: bq.category || "General",
      options: opts,
      correct: bq.question_type === "paragraph" ? "" : opts.indexOf(bq.correct_answer),
      marks: bq.marks || 1,
    };
    setQuestions([...questions, newQ]);
    setShowBankPicker(false);
  };

  const handlePublish = async () => {
    if (!examName.trim()) { toast("Please name your assessment.", "warning"); return; }
    const hasEmptyQuestion = questions.some(q => !q.text.trim());
    if (hasEmptyQuestion) { toast("Please fill in all question texts.", "warning"); return; }

    setPublishing(true);
    try {
      const mappedQuestions = questions.map((q, idx) => ({
        question_id: q.bankQuestionId || null,
        question_text: q.text,
        question_type: q.type === "tf" ? "true_false" : q.type,
        options: q.type !== "paragraph" ? q.options : [],
        correct_answer:
          q.type === "mcq"
            ? q.options[q.correct]
            : q.type === "tf"
            ? q.correct === 0 ? "True" : "False"
            : null,
        marks: q.marks || 1,
        category: q.category || "General",
        order_index: idx,
      }));

      const res = await examsAPI.create({
        title: examName,
        passcode: settings.password || null,
        duration: Number(settings.timer) || 60,
        pass_mark: Number(settings.passMark) || 50,
        proctoring_policy: settings.selectedPolicy,
        allow_copy_paste: !settings.restrictCopyPaste,
        randomize_questions: settings.isRandomized,
        show_result_to_student: settings.showResultToStudent,
        show_correct_answers: settings.showCorrectAnswers,
        allowed_emails: allowedEmails.length > 0 ? allowedEmails : null,
        questions: mappedQuestions,
      });

      setPublishedExam(res.data);
      setIsPublished(true);
    } catch (err) {
      toast(err.response?.data?.error || "Failed to publish exam.", "error");
    } finally {
      setPublishing(false);
    }
  };

  if (isPublished && publishedExam) {
    return (
      <div style={deliveryOverlay}>
        <div style={deliveryCard}>
          <div style={successIcon}><FiCheckCircle size={40} color="#22c55e" /></div>
          <h2 style={{ margin: "0 0 8px" }}>Assessment Live!</h2>
          <p style={{ color: "#64748b", marginBottom: "32px" }}>
            "{examName}" is ready. Share the <strong>Exam Code</strong> and{" "}
            <strong>Password</strong> with students.
          </p>

          <div style={linkBox}>
            <FiTag color="#1e40af" />
            <span style={linkLabel}>Exam Code</span>
            <span style={linkText}>{publishedExam.exam_code}</span>
            <button
              onClick={() => { navigator.clipboard.writeText(publishedExam.exam_code); toast("Exam code copied.", "success"); }}
              style={copyActionBtn}
            >
              <FiCopy /> Copy
            </button>
          </div>

          {publishedExam.passcode && (
            <div style={{ ...linkBox, marginTop: "10px" }}>
              <FiLock color="#94a3b8" />
              <span style={linkLabel}>Password</span>
              <span style={linkText}>{publishedExam.passcode}</span>
              <button
                onClick={() => { navigator.clipboard.writeText(publishedExam.passcode); toast("Passcode copied.", "success"); }}
                style={copyActionBtn}
              >
                <FiCopy /> Copy
              </button>
            </div>
          )}

          <div style={btnGroupVertical}>
            <button onClick={() => nav("/admin/dashboard")} style={previewBtn}>
              Go to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={containerStyle}>
      <header style={headerStyle}>
        <div style={headerLeft}>
          <button onClick={() => nav("/admin/dashboard")} style={iconBtn}><FiChevronLeft /> Dashboard</button>
          <div style={divider} />
          <h2 style={brandTitle}>Assessment Builder</h2>
        </div>
        <div style={{ display: "flex", gap: "12px" }}>
          <button onClick={openBankPicker} style={bankBtn}><FiDatabase /> From Bank</button>
          <button onClick={handlePublish} style={publishBtn} disabled={publishing}>
            <FiSave /> {publishing ? "Publishing..." : "Save & Publish"}
          </button>
        </div>
      </header>

      {/* Bank Picker Modal */}
      {showBankPicker && (
        <div style={modalOverlay}>
          <div style={modalCard}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
              <h3 style={{ margin: 0 }}>Select from Question Bank</h3>
              <button onClick={() => setShowBankPicker(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "#94a3b8" }}><FiX size={20} /></button>
            </div>
            {loadingBank ? (
              <p style={{ textAlign: "center", color: "#94a3b8" }}>Loading...</p>
            ) : bankQuestions.length === 0 ? (
              <p style={{ textAlign: "center", color: "#94a3b8" }}>No questions in your bank yet. <br />Go to Question Bank to add some.</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px", maxHeight: "400px", overflowY: "auto" }}>
                {bankQuestions.map(bq => (
                  <div key={bq.id} style={bankQCard} onClick={() => addFromBank(bq)}>
                    <div style={{ fontSize: "0.75rem", fontWeight: "800", color: "#1e40af", marginBottom: "4px" }}>
                      {bq.question_type.toUpperCase()} · {bq.category}
                    </div>
                    <div style={{ fontSize: "0.9rem", color: "#1e293b" }}>{bq.question_text}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <div style={workspaceStyle}>
        {/* LEFT: Settings Panel */}
        <aside style={configPanel}>
          <div style={panelSection}>
            <h4 style={panelHeader}><FiImage /> Branding & Identity</h4>
            <div style={logoUploadContainer} onClick={() => logoInputRef.current.click()}>
              {logo ? (
                <img src={logo} alt="Logo" style={logoPreview} />
              ) : (
                <div style={logoPlaceholder}><FiCamera size={20} /><span>Upload Logo</span></div>
              )}
              <input type="file" ref={logoInputRef} onChange={handleLogoUpload} style={{ display: "none" }} accept="image/*" />
            </div>
            <div style={inputGroup}>
              <label style={inputLabel}>Assessment Title</label>
              <input
                style={textInput}
                value={examName}
                onChange={(e) => setExamName(e.target.value)}
                placeholder="e.g., Mathematics Midterm"
              />
            </div>
          </div>

          <div style={panelSection}>
            <h4 style={panelHeader}><FiShield /> Proctored Security</h4>
            <div style={policyToggle}>
              {[
                { key: "strict",   label: "STRICT",   limit: "1 strike"  },
                { key: "moderate", label: "MODERATE", limit: "3 strikes" },
                { key: "lenient",  label: "LENIENT",  limit: "∞"         },
              ].map(({ key, label, limit }) => (
                <button
                  key={key}
                  onClick={() => updateSetting("selectedPolicy", key)}
                  style={policyBtn(settings.selectedPolicy === key, key)}
                >
                  <span>{label}</span>
                  <span style={{ fontSize: "0.55rem", opacity: 0.8, display: "block", marginTop: "2px" }}>{limit}</span>
                </button>
              ))}
            </div>
          </div>

          <div style={panelSection}>
            <h4 style={panelHeader}><FiZap /> Scoring & Time</h4>
            <div style={flexRow}>
              <div style={inputGroup}>
                <label style={inputLabel}><FiClock /> Minutes</label>
                <input type="number" style={textInput} value={settings.timer} onChange={(e) => updateSetting("timer", e.target.value)} min={1} />
              </div>
              <div style={inputGroup}>
                <label style={inputLabel}><FiCheckCircle /> Pass %</label>
                <input type="number" style={textInput} value={settings.passMark} onChange={(e) => updateSetting("passMark", e.target.value)} min={0} max={100} />
              </div>
            </div>
          </div>

          <div style={panelSection}>
            <h4 style={panelHeader}><FiLock /> Access Control</h4>
            <div style={inputGroup}>
              <label style={inputLabel}>Access Password</label>
              <input type="text" style={textInput} placeholder="Leave blank for no password" value={settings.password} onChange={(e) => updateSetting("password", e.target.value)} />
            </div>
            <div style={toggleRow} onClick={() => updateSetting("isRandomized", !settings.isRandomized)}>
              <span style={inputLabel}><FiShuffle size={11} /> Randomize Questions</span>
              <div style={switchStyle(settings.isRandomized)}><div style={switchKnob(settings.isRandomized)} /></div>
            </div>
            <div style={toggleRow} onClick={() => updateSetting("restrictCopyPaste", !settings.restrictCopyPaste)}>
              <span style={inputLabel}>Disable Copy/Paste</span>
              <div style={switchStyle(settings.restrictCopyPaste)}><div style={switchKnob(settings.restrictCopyPaste)} /></div>
            </div>
            <div style={inputGroup}>
              <label style={inputLabel}><FiMail size={11} /> Allowed Emails <span style={{ color: "#10b981", marginLeft: 4 }}>(leave empty = open to all)</span></label>
              <div style={{ display: "flex", gap: "8px" }}>
                <input
                  type="email"
                  style={{ ...textInput, flex: 1, marginBottom: 0 }}
                  placeholder="student@email.com"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addEmail(); } }}
                />
                <button onClick={addEmail} style={addEmailBtn} title="Add email"><FiPlus size={24} /></button>
                <button onClick={() => emailFileRef.current.click()} style={{ ...addEmailBtn, background: "#7c3aed" }} title="Import from CSV / Excel"><FiUpload size={18} /></button>
                <input ref={emailFileRef} type="file" accept=".csv,.xlsx,.xls" style={{ display: "none" }} onChange={handleEmailFileImport} />
              </div>
              {allowedEmails.length > 0 && (
                <div style={emailChipContainer}>
                  {allowedEmails.map((email) => (
                    <div key={email} style={emailChip}>
                      <span style={{ fontSize: "0.75rem" }}>{email}</span>
                      <button onClick={() => removeEmail(email)} style={chipRemoveBtn}><FiX size={10} /></button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div style={panelSection}>
            <h4 style={panelHeader}><FiCheckCircle /> Results Visibility</h4>
            <div style={toggleRow} onClick={() => {
              const next = !settings.showResultToStudent;
              setSettings({ ...settings, showResultToStudent: next, showCorrectAnswers: next ? settings.showCorrectAnswers : false });
            }}>
              <span style={inputLabel}>Show results to student</span>
              <div style={switchStyle(settings.showResultToStudent)}><div style={switchKnob(settings.showResultToStudent)} /></div>
            </div>
            <div style={{ ...toggleRow, opacity: settings.showResultToStudent ? 1 : 0.4, pointerEvents: settings.showResultToStudent ? "auto" : "none" }}
              onClick={() => settings.showResultToStudent && updateSetting("showCorrectAnswers", !settings.showCorrectAnswers)}>
              <span style={inputLabel}>Show correct answers</span>
              <div style={switchStyle(settings.showCorrectAnswers)}><div style={switchKnob(settings.showCorrectAnswers)} /></div>
            </div>
          </div>
        </aside>

        {/* RIGHT: Question Canvas */}
        <main style={canvasStyle}>
          <div style={canvasHeader}>
            <h3 style={{ margin: 0 }}>Questions <span style={qCountBadge}>{questions.length}</span></h3>
            <div style={addActions}>
              <button onClick={() => addQuestion("mcq")} style={typeBtn}><FiList /> MCQ</button>
              <button onClick={() => addQuestion("tf")} style={typeBtn}><FiCheckCircle /> T/F</button>
              <button onClick={() => addQuestion("paragraph")} style={typeBtn}><FiTag /> Paragraph</button>
            </div>
          </div>

          {questions.map((q, idx) => (
            <div key={q.id} style={qCard}>
              <div style={qCardHeader}>
                <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
                  <span style={qNumber}>{idx + 1 < 10 ? `0${idx + 1}` : idx + 1}</span>
                  <span style={qTypeBadge(q.type)}>
                    {q.type === "mcq" ? "MCQ" : q.type === "tf" ? "True/False" : "Paragraph"}
                  </span>
                  {q.bankQuestionId && <span style={bankTag}><FiDatabase size={10} /> from bank</span>}
                  <div style={categoryWrapper}>
                    <FiTag size={12} color="#94a3b8" />
                    <input
                      style={categoryInput}
                      value={q.category}
                      onChange={(e) => {
                        const up = [...questions]; up[idx].category = e.target.value; setQuestions(up);
                      }}
                      placeholder="Category..."
                    />
                  </div>
                </div>
                <button onClick={() => setQuestions(questions.filter(x => x.id !== q.id))} style={deleteBtn}><FiTrash2 size={18} /></button>
              </div>

              <textarea
                style={qTextArea}
                placeholder="Type your question here..."
                value={q.text}
                onChange={(e) => {
                  const up = [...questions]; up[idx].text = e.target.value; setQuestions(up);
                }}
              />

              {q.type === "mcq" && (
                <div style={optionsGrid}>
                  {q.options.map((opt, oIdx) => (
                    <div key={oIdx} style={optionInputRow}>
                      <input
                        type="radio"
                        checked={q.correct === oIdx}
                        onChange={() => {
                          const up = [...questions]; up[idx].correct = oIdx; setQuestions(up);
                        }}
                      />
                      <input
                        style={optionText}
                        value={opt}
                        onChange={(e) => {
                          const up = [...questions]; up[idx].options[oIdx] = e.target.value; setQuestions(up);
                        }}
                        placeholder={`Option ${oIdx + 1}`}
                      />
                    </div>
                  ))}
                </div>
              )}

              {q.type === "tf" && (
                <div style={optionsGrid}>
                  {["True", "False"].map((opt, oIdx) => (
                    <div key={oIdx} style={{ ...optionInputRow, background: q.correct === oIdx ? "#f0fdf4" : "#f8fafc" }}>
                      <input
                        type="radio"
                        checked={q.correct === oIdx}
                        onChange={() => {
                          const up = [...questions]; up[idx].correct = oIdx; setQuestions(up);
                        }}
                      />
                      <span style={{ fontSize: "0.9rem", color: "#475569" }}>{opt}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </main>
      </div>
    </div>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────
const containerStyle = { background: "#f8fafc", minHeight: "100vh", fontFamily: "Inter, sans-serif", paddingBottom: "100px" };
const headerStyle = { display: "flex", justifyContent: "space-between", alignItems: "center", background: "#fff", padding: "0 40px", height: "80px", borderBottom: "1px solid #e2e8f0", position: "sticky", top: 0, zIndex: 10 };
const headerLeft = { display: "flex", alignItems: "center", gap: "24px" };
const brandTitle = { fontSize: "1.1rem", margin: 0, fontWeight: "700", color: "#0f172a" };
const divider = { height: "32px", width: "1px", background: "#e2e8f0" };
const workspaceStyle = { display: "flex", maxWidth: "1250px", margin: "40px auto", gap: "40px", padding: "0 20px", alignItems: "flex-start" };
const configPanel = { width: "340px", position: "sticky", top: "120px" };
const canvasStyle = { flex: 1 };
const panelSection = { background: "#fff", padding: "24px", borderRadius: "16px", border: "1px solid #e2e8f0", marginBottom: "20px", boxShadow: "0 1px 3px rgba(0,0,0,0.02)" };
const panelHeader = { margin: "0 0 16px 0", fontSize: "0.75rem", color: "#64748b", display: "flex", alignItems: "center", gap: "8px", textTransform: "uppercase", letterSpacing: "0.05em", fontWeight: "800" };
const inputGroup = { marginBottom: "16px", flex: 1 };
const textInput = { width: "100%", padding: "12px", borderRadius: "10px", border: "1px solid #e2e8f0", boxSizing: "border-box", fontSize: "0.9rem", background: "#fcfcfc" };
const inputLabel = { display: "flex", alignItems: "center", gap: "5px", fontSize: "0.75rem", fontWeight: "700", color: "#475569", marginBottom: "8px" };
const flexRow = { display: "flex", gap: "12px" };
const toggleRow = { display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer", marginBottom: "16px" };
const logoUploadContainer = { width: "100%", height: "100px", border: "2px dashed #e2e8f0", borderRadius: "12px", marginBottom: "20px", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", overflow: "hidden", transition: "0.2s", background: "#fbfcfe" };
const logoPlaceholder = { display: "flex", flexDirection: "column", alignItems: "center", gap: "8px", color: "#94a3b8", fontSize: "0.8rem", fontWeight: "600" };
const logoPreview = { width: "100%", height: "100%", objectFit: "contain", padding: "10px" };
const switchStyle = (active) => ({ width: "36px", height: "20px", background: active ? "#22c55e" : "#cbd5e1", borderRadius: "12px", padding: "2px", transition: "0.3s" });
const switchKnob = (active) => ({ width: "16px", height: "16px", background: "#fff", borderRadius: "50%", transform: active ? "translateX(16px)" : "translateX(0)", transition: "0.3s" });
const policyToggle = { display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "6px", background: "#f1f5f9", padding: "6px", borderRadius: "12px" };
const policyBtn = (active, p) => ({ border: "none", padding: "10px 0", borderRadius: "8px", fontSize: "0.65rem", fontWeight: "800", cursor: "pointer", background: active ? (p === "strict" ? "#ef4444" : "#0f172a") : "transparent", color: active ? "#fff" : "#64748b", transition: "0.2s" });
const canvasHeader = { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "32px" };
const qCountBadge = { background: "#e2e8f0", color: "#475569", padding: "2px 10px", borderRadius: "20px", fontSize: "0.8rem", marginLeft: "8px" };
const addActions = { display: "flex", gap: "10px" };
const typeBtn = { display: "flex", color: "#0f172a", alignItems: "center", gap: "6px", background: "#fff", border: "1px solid #e2e8f0", padding: "8px 16px", borderRadius: "10px", cursor: "pointer", fontWeight: "700", fontSize: "0.8rem", boxShadow: "0 2px 4px rgba(0,0,0,0.04)" };
const qCard = { background: "#fff", padding: "32px", borderRadius: "20px", border: "1px solid #e2e8f0", marginBottom: "24px", boxShadow: "0 4px 6px -1px rgba(0,0,0,0.02)" };
const qCardHeader = { display: "flex", justifyContent: "space-between", marginBottom: "20px", alignItems: "center" };
const qNumber = { fontWeight: "900", color: "#e2e8f0", fontSize: "1.5rem", fontFamily: "monospace" };
const qTypeBadge = (t) => ({ padding: "3px 10px", borderRadius: "20px", fontSize: "0.65rem", fontWeight: "800", background: t === "mcq" ? "#eff6ff" : t === "tf" ? "#f0fdf4" : "#fef9c3", color: t === "mcq" ? "#1e40af" : t === "tf" ? "#16a34a" : "#a16207" });
const bankTag = { fontSize: "0.65rem", color: "#7c3aed", background: "#f5f3ff", padding: "2px 8px", borderRadius: "20px", fontWeight: "700", display: "flex", alignItems: "center", gap: "4px" };
const categoryWrapper = { display: "flex", alignItems: "center", gap: "8px", background: "#f1f5f9", padding: "6px 14px", borderRadius: "30px" };
const categoryInput = { border: "none", background: "transparent", fontSize: "0.75rem", fontWeight: "700", color: "#475569", outline: "none", width: "110px" };
const qTextArea = { width: "100%", minHeight: "100px", padding: "16px", border: "1px solid #e2e8f0", borderRadius: "12px", fontSize: "1.05rem", boxSizing: "border-box", lineHeight: "1.6", outlineColor: "#0f172a", background: "#fafafa" };
const optionsGrid = { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginTop: "24px" };
const optionInputRow = { display: "flex", alignItems: "center", gap: "12px", background: "#fff", padding: "12px 16px", borderRadius: "12px", border: "1px solid #e2e8f0" };
const optionText = { border: "none", background: "transparent", width: "100%", fontSize: "0.95rem", outline: "none", color: "#1e293b" };
const publishBtn = { background: "#22c55e", color: "#fff", border: "none", padding: "12px 28px", borderRadius: "12px", fontWeight: "700", cursor: "pointer", display: "flex", alignItems: "center", gap: "8px", boxShadow: "0 4px 12px rgba(34, 197, 94, 0.2)" };
const bankBtn = { background: "#f5f3ff", color: "#7c3aed", border: "1px solid #e9d5ff", padding: "10px 18px", borderRadius: "12px", fontWeight: "600", cursor: "pointer", display: "flex", alignItems: "center", gap: "8px", fontSize: "0.85rem" };
const iconBtn = { background: "none", border: "none", color: "#64748b", cursor: "pointer", display: "flex", alignItems: "center", gap: "8px", fontWeight: "600" };
const deleteBtn = { color: "#94a3b8", background: "#f8fafc", border: "none", cursor: "pointer", padding: "8px", borderRadius: "8px" };

// Publish success
const deliveryOverlay = { position: "fixed", inset: 0, background: "#f8fafc", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 };
const deliveryCard = { background: "#fff", padding: "48px", borderRadius: "32px", border: "1px solid #e2e8f0", textAlign: "center", maxWidth: "520px", width: "90%", boxShadow: "0 25px 50px -12px rgba(0,0,0,0.1)" };
const successIcon = { background: "#f0fdf4", width: "90px", height: "90px", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 24px" };
const linkBox = { display: "flex", alignItems: "center", gap: "12px", background: "#f1f5f9", padding: "14px 16px", borderRadius: "14px", border: "1px solid #e2e8f0", marginTop: "8px", textAlign: "left" };
const linkLabel = { fontSize: "0.65rem", fontWeight: "800", color: "#94a3b8", textTransform: "uppercase", whiteSpace: "nowrap" };
const linkText = { fontSize: "0.95rem", color: "#0f172a", fontFamily: "monospace", fontWeight: "800", flex: 1 };
const copyActionBtn = { background: "#0f172a", color: "#fff", border: "none", padding: "8px 14px", borderRadius: "10px", fontSize: "0.75rem", fontWeight: "600", cursor: "pointer", display: "flex", alignItems: "center", gap: "6px" };
const btnGroupVertical = { display: "flex", flexDirection: "column", gap: "12px", marginTop: "32px" };
const previewBtn = { background: "#0f172a", color: "#fff", border: "none", padding: "14px", borderRadius: "14px", fontWeight: "600", cursor: "pointer" };

// Bank picker modal
const modalOverlay = { position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 };
const modalCard = { background: "#fff", borderRadius: "20px", padding: "32px", width: "90%", maxWidth: "500px" };
const bankQCard = { padding: "14px 16px", borderRadius: "12px", border: "1px solid #e2e8f0", cursor: "pointer", background: "#fafafa" };

// Allowed emails
const addEmailBtn = { background: "#1e40af", color: "#fff", border: "none", width: "50px", height: "50px", flexShrink: 0, borderRadius: "10px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" };
const emailChipContainer = { display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "10px" };
const emailChip = { display: "flex", alignItems: "center", gap: "6px", background: "#eff6ff", border: "1px solid #bfdbfe", padding: "4px 10px", borderRadius: "20px", color: "#1e40af" };
const chipRemoveBtn = { background: "none", border: "none", cursor: "pointer", color: "#93c5fd", padding: "0", display: "flex", alignItems: "center" };
