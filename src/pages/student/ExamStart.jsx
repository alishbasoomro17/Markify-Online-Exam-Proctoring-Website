import React, { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useExam } from "../../context/ExamContext";
import { examsAPI } from "../../services/api";
import { useToast } from "../../context/ToastContext";
import { motion } from "framer-motion";
import { FiPlay, FiAlertCircle, FiInfo, FiShield, FiCpu, FiEye, FiLock, FiUser, FiHash } from "react-icons/fi";
import StrictPolicy from "../../strategy/StrictPolicy";
import ModeratePolicy from "../../strategy/ModeratePolicy";
import LenientPolicy from "../../strategy/LenientPolicy";

const FloatingBackground = () => {
  const symbols = ["∑", "π", "√", "∆", "Ω", "∫", "≈", "∞", "{ }", "log", "%", "θ", "λ", "μ"];
  const particles = Array.from({ length: 15 });
  return (
    <div style={styles.bgContainer}>
      {particles.map((_, i) => (
        <motion.div
          key={i}
          style={{
            ...styles.floatingSymbol,
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
            fontSize: `${Math.random() * (120 - 60) + 60}px`,
          }}
          animate={{ x: [0, Math.random() * 50 - 25, 0], y: [0, Math.random() * 80 - 40, 0], rotate: [0, 10, -10, 0], opacity: [0.03, 0.08, 0.03] }}
          transition={{ duration: 15 + Math.random() * 10, repeat: Infinity, ease: "easeInOut" }}
        >
          {symbols[i % symbols.length]}
        </motion.div>
      ))}
    </div>
  );
};

export default function ExamStart() {
  const { startExam, setPolicy } = useExam();
  const nav = useNavigate();
  const { show: toast } = useToast();

  const [examCode, setExamCode] = useState("");
  const [rollNo, setRollNo] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [verifiedExam, setVerifiedExam] = useState(null);
  const [botMessage, setBotMessage] = useState("Welcome! I'm Marky, your AI Proctor.");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleVerify = async () => {
    if (!examCode.trim()) return setError("Please enter an exam code.");
    setError("");
    setLoading(true);
    try {
      const res = await examsAPI.verify(examCode.trim().toUpperCase(), passwordInput || null);
      const { exam, questions } = res.data;
      const normalized = {
        id: exam.id,
        exam_code: exam.exam_code,
        title: exam.title,
        duration: exam.duration,
        pass_mark: exam.pass_mark,
        proctoring_policy: exam.proctoring_policy,
        selectedPolicy: exam.proctoring_policy,
        allow_copy_paste: exam.allow_copy_paste,
        randomize_questions: exam.randomize_questions,
        show_result_to_student: exam.show_result_to_student,
        show_correct_answers:   exam.show_correct_answers,
        questions: questions.map((q) => ({
          id: q.id,
          type: q.question_type === "true_false" ? "tf" : q.question_type,
          text: q.question_text,
          options: Array.isArray(q.options) ? q.options : JSON.parse(q.options || "[]"),
          correct: -1,
          marks: q.marks || 1,
          category: q.category,
        })),
      };
      setVerifiedExam(normalized);
      setBotMessage(`Ready for "${exam.title}"? You've got ${exam.duration} minutes!`);

      const policy = exam.proctoring_policy || "moderate";
      if (policy === "strict")        setPolicy(new StrictPolicy());
      else if (policy === "moderate") setPolicy(new ModeratePolicy());
      else                            setPolicy(new LenientPolicy());
    } catch (err) {
      const errCode = err.response?.data?.error;
      if (errCode === "already_submitted") {
        toast("You have already completed this exam and cannot retake it.", "error", 5000);
        setError("This exam has already been submitted by your account.");
      } else if (errCode === "not_allowed") {
        toast("Access denied. Your email is not on the allowed list.", "error", 5000);
        setError(err.response.data.message);
      } else {
        setError(err.response?.data?.error || "Could not verify exam. Check the code and password.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleStart = async () => {
    if (!verifiedExam) return;
    if (!rollNo.trim()) return setError("Please enter your Roll Number.");
    if (!agreed)        return setError("Please agree to the proctoring guidelines.");

    setLoading(true);
    try {
      // State machine on the server:
      //   IdleState       → creates Redis session, returns { status: "started",      resumed: false }
      //   InProgressState → returns same session,  returns { status: "in_progress",  resumed: true  }
      //   SubmittedState  → 409 already_submitted
      await examsAPI.startAttempt(verifiedExam.id);
    } catch (err) {
      const errCode = err.response?.data?.error;
      if (errCode === "already_submitted") {
        toast("You have already submitted this exam.", "error", 5000);
        setError("This exam has already been submitted by your account.");
      } else {
        setError(err.response?.data?.message || "Failed to start exam. Please try again.");
      }
      setLoading(false);
      return;
    }

    sessionStorage.setItem("current_exam_data", JSON.stringify(verifiedExam));
    localStorage.setItem("current_student_roll", rollNo.trim());

    document.documentElement.requestFullscreen().catch(() => {});
    startExam();
    setLoading(false);
    nav("/exam");
  };

  return (
    <div style={styles.pageWrapper}>
      <FloatingBackground />

      {/* Marky Bot */}
      <div style={styles.botContainer}>
        <div style={styles.speechBubble}>
          {botMessage}
          <div style={styles.bubbleArrow}></div>
        </div>
        <div style={styles.botBody}>
          <div style={styles.botHead}>
            <motion.div animate={{ scaleY: [1, 0.1, 1] }} transition={{ repeat: Infinity, duration: 4, times: [0, 0.1, 0.2] }} style={styles.botEye} />
            <motion.div animate={{ scaleY: [1, 0.1, 1] }} transition={{ repeat: Infinity, duration: 4, times: [0, 0.1, 0.2] }} style={styles.botEye} />
          </div>
          <div style={styles.botAntenna}></div>
        </div>
      </div>

      <div style={styles.mainContainer}>
        {/* LEFT: Instructions */}
        <div style={styles.instructionSide}>
          <div style={styles.logo}>Markify<span style={{ color: "#10b981" }}>.</span></div>
          <h4 style={styles.sectionTitle}>System Instructions</h4>
          <p style={styles.subtitle}>Read these guidelines carefully before starting.</p>
          <div style={styles.policyList}>
            <div style={styles.policyCard}>
              <div style={styles.iconCircle}><FiEye size={18} color="#1e40af" /></div>
              <div>
                <strong style={styles.policyName}>AI Proctoring</strong>
                <p style={styles.policyDesc}>Your session is monitored. Tab switching and fullscreen exits are flagged.</p>
              </div>
            </div>
            <div style={styles.policyCard}>
              <div style={styles.iconCircle}><FiShield size={18} color="#1e40af" /></div>
              <div>
                <strong style={styles.policyName}>One Attempt Only</strong>
                <p style={styles.policyDesc}>You may not retake this exam once submitted.</p>
              </div>
            </div>
            <div style={styles.policyCard}>
              <div style={styles.iconCircle}><FiCpu size={18} color="#1e40af" /></div>
              <div>
                <strong style={styles.policyName}>Auto-Submission</strong>
                <p style={styles.policyDesc}>Exam is auto-submitted on timeout or policy violation limit.</p>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: Entry Form */}
        <div style={styles.selectionSide}>
          <h4 style={styles.sectionTitle}>Assessment Hub</h4>
          <p style={styles.subtitle}>Enter your exam code to get started.</p>

          {/* Exam Code + Verify */}
          <div style={styles.selectionBox}>
            <label style={styles.labelStyle}><FiHash size={12} /> Exam Code</label>
            <div style={styles.verifyRow}>
              <input
                type="text"
                placeholder="e.g. MRK-ABC123"
                name="exam_code_unique"
                style={{ ...styles.selectInput, flex: 1, textTransform: "uppercase" }}
                value={examCode}
                onChange={(e) => { setExamCode(e.target.value); setVerifiedExam(null); }}
              />
              <motion.button
                whileTap={{ scale: 0.96 }}
                onClick={handleVerify}
                style={styles.verifyBtn}
                disabled={loading}
              >
                {loading ? "..." : "Verify"}
              </motion.button>
            </div>
          </div>

          {/* Password field */}
          <div style={styles.selectionBox}>
            <label style={styles.labelStyle}><FiLock size={12} /> Exam Password (if required)</label>
            <input
              type="password"
              placeholder="Enter exam password"
              style={styles.selectInput}
              value={passwordInput}
              autoComplete="new-password"
              onChange={(e) => setPasswordInput(e.target.value)}
            />
          </div>

          {/* Roll Number */}
          <div style={styles.selectionBox}>
            <label style={styles.labelStyle}><FiUser size={12} /> Your Roll Number</label>
            <input
              type="text"
              placeholder="e.g. SE-042"
              style={styles.selectInput}
              value={rollNo}
              onChange={(e) => setRollNo(e.target.value)}
            />
          </div>

          {/* Verified Exam Details */}
          {verifiedExam && (
            <div style={styles.detailsBox}>
              <div style={styles.verifiedBadge}>✓ Exam Verified</div>
              <div style={styles.detailRow}>
                <FiInfo color="#1e40af" />
                <span style={styles.detailText}><strong>{verifiedExam.title}</strong></span>
              </div>
              <div style={styles.detailRow}>
                <FiCpu color="#1e40af" />
                <span style={styles.detailText}>Duration: <strong>{verifiedExam.duration} Minutes</strong></span>
              </div>
              <div style={styles.detailRow}>
                <FiAlertCircle color={verifiedExam.proctoring_policy === "strict" ? "#ef4444" : "#f59e0b"} />
                <span style={styles.detailText}>
                  Integrity:{" "}
                  <strong style={{ color: verifiedExam.proctoring_policy === "strict" ? "#ef4444" : "#1e40af" }}>
                    {(verifiedExam.proctoring_policy || "MODERATE").toUpperCase()}
                  </strong>
                </span>
              </div>
            </div>
          )}

          {error && <p style={styles.errorMsg}>{error}</p>}

          <div style={styles.agreementSection}>
            <label style={styles.checkboxLabel}>
              <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} style={styles.checkbox} />
              <span>I agree to the proctoring guidelines and security protocols.</span>
            </label>
          </div>

          <motion.button
            whileHover={agreed && verifiedExam && !loading ? { scale: 1.02, backgroundColor: "#1e3a8a" } : {}}
            whileTap={agreed && verifiedExam && !loading ? { scale: 0.98 } : {}}
            disabled={!agreed || !verifiedExam || loading}
            onClick={handleStart}
            style={agreed && verifiedExam && !loading ? styles.startBtnActive : styles.startBtnDisabled}
          >
            <FiPlay /> {loading ? "STARTING..." : "START ASSESSMENT"}
          </motion.button>
        </div>
      </div>
    </div>
  );
}

const styles = {
  pageWrapper: { display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh", width: "100vw", fontFamily: "'Plus Jakarta Sans', sans-serif", background: "#f8fafc", position: "relative", overflow: "hidden" },
  bgContainer: { position: "absolute", top: 0, left: 0, width: "100%", height: "100%", zIndex: 10, pointerEvents: "none" },
  floatingSymbol: { position: "absolute", fontWeight: "900", color: "#1e40af", userSelect: "none" },
  botContainer: { position: "fixed", bottom: "40px", right: "60px", zIndex: 100, display: "flex", flexDirection: "column", alignItems: "center" },
  speechBubble: { background: "#1e40af", color: "#fff", padding: "12px 20px", borderRadius: "18px", fontSize: "0.8rem", fontWeight: "700", marginBottom: "15px", maxWidth: "200px", textAlign: "center", position: "relative", boxShadow: "0 10px 25px rgba(30, 64, 175, 0.2)" },
  bubbleArrow: { position: "absolute", bottom: "-8px", left: "50%", transform: "translateX(-50%)", width: "0", height: "0", borderLeft: "10px solid transparent", borderRight: "10px solid transparent", borderTop: "10px solid #1e40af" },
  botBody: { width: "55px", height: "45px", background: "#1e40af", borderRadius: "14px 14px 22px 22px", position: "relative", borderBottom: "4px solid #1e3a8a" },
  botHead: { width: "40px", height: "22px", background: "#fff", borderRadius: "6px", margin: "10px auto", display: "flex", justifyContent: "space-evenly", alignItems: "center" },
  botEye: { width: "7px", height: "7px", background: "#1e40af", borderRadius: "50%" },
  botAntenna: { width: "4px", height: "10px", background: "#1e40af", position: "absolute", top: "-10px", left: "50%", transform: "translateX(-50%)", borderRadius: "2px" },
  mainContainer: { display: "flex", width: "1000px", background: "rgba(255, 255, 255, 0.85)", backdropFilter: "blur(20px)", borderRadius: "32px", border: "1px solid #fff", boxShadow: "0 40px 100px rgba(30, 64, 175, 0.08)", overflow: "hidden", zIndex: 1 },
  instructionSide: { flex: 1, padding: "50px", background: "rgba(255, 255, 255, 0.3)", borderRight: "1px solid rgba(0,0,0,0.05)" },
  selectionSide: { flex: 1, padding: "50px", display: "flex", flexDirection: "column", justifyContent: "center" },
  logo: { fontSize: "1.4rem", fontWeight: "900", color: "#0f172a", marginBottom: "40px", letterSpacing: "-1px" },
  sectionTitle: { fontSize: "1.8rem", margin: "0 0 10px 0", fontWeight: "800", color: "#0f172a" },
  subtitle: { color: "#64748b", marginBottom: "35px", fontSize: "0.9rem" },
  policyList: { display: "flex", flexDirection: "column", gap: "25px" },
  policyCard: { display: "flex", gap: "16px", alignItems: "center" },
  iconCircle: { width: "42px", height: "42px", borderRadius: "12px", background: "#f1f5f9", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 },
  policyName: { display: "block", fontSize: "0.95rem", color: "#0f172a", fontWeight: "700" },
  policyDesc: { fontSize: "0.8rem", color: "#64748b", margin: "2px 0 0 0", lineHeight: "1.5" },
  selectionBox: { marginBottom: "18px" },
  labelStyle: { display: "flex", alignItems: "center", gap: "5px", marginBottom: "8px", fontWeight: "800", fontSize: "0.7rem", color: "#94a3b8", textTransform: "uppercase" },
  selectInput: { width: "100%", padding: "14px", borderRadius: "12px", background: "#fff", border: "1px solid #e2e8f0", color: "#0f172a", outline: "none", fontSize: "0.95rem", fontWeight: "600", boxSizing: "border-box" },
  verifyRow: { display: "flex", gap: "10px" },
  verifyBtn: { background: "#1e40af", color: "#fff", border: "none", padding: "0 20px", borderRadius: "12px", fontWeight: "700", cursor: "pointer", fontSize: "0.85rem", whiteSpace: "nowrap" },
  detailsBox: { background: "#f0fdf4", padding: "16px 20px", borderRadius: "14px", marginBottom: "18px", display: "flex", flexDirection: "column", gap: "10px", border: "1px solid #bbf7d0" },
  verifiedBadge: { fontSize: "0.7rem", fontWeight: "800", color: "#16a34a", textTransform: "uppercase" },
  detailRow: { display: "flex", alignItems: "center", gap: "12px", fontSize: "0.9rem", color: "#475569" },
  detailText: { fontSize: "0.9rem", color: "#475569" },
  errorMsg: { background: "#fef2f2", color: "#ef4444", padding: "10px 14px", borderRadius: "10px", fontSize: "0.8rem", fontWeight: "600", margin: "0 0 16px" },
  agreementSection: { marginBottom: "25px" },
  checkboxLabel: { display: "flex", gap: "10px", fontSize: "0.8rem", color: "#64748b", cursor: "pointer", fontWeight: "500" },
  checkbox: { accentColor: "#1e40af" },
  startBtnActive: { width: "100%", padding: "18px", borderRadius: "14px", border: "none", fontWeight: "800", fontSize: "0.95rem", cursor: "pointer", background: "#1e40af", color: "#fff", display: "flex", justifyContent: "center", alignItems: "center", gap: "10px", boxShadow: "0 10px 25px rgba(30, 64, 175, 0.2)" },
  startBtnDisabled: { width: "100%", padding: "18px", borderRadius: "14px", border: "none", fontWeight: "800", fontSize: "0.95rem", background: "#f1f5f9", color: "#94a3b8", cursor: "not-allowed", display: "flex", justifyContent: "center", alignItems: "center", gap: "10px" },
};
