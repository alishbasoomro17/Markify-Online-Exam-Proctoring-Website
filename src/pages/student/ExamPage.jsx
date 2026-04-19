import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { useExam } from "../../context/ExamContext";
import { submissionsAPI, examsAPI } from "../../services/api";
import { FiClock, FiShield, FiCheckCircle, FiAlertTriangle } from "react-icons/fi";

export default function ExamPage() {
  const { state, policy, submitExam, startExam, executePolicy } = useExam();
  const nav = useNavigate();

  const [lastWarning, setLastWarning]     = useState(null);
  const [answers, setAnswers]             = useState({});
  const [sessionStatus, setSessionStatus] = useState("checking");
  // "checking"  → verifying with server (shows spinner)
  // "active"    → exam is live, timer running
  // "submitted" → already done, redirect to /completed
  // "none"      → no session at all, redirect to /student/start

  const violationsRef   = useRef([]);
  const startTimeRef    = useRef(Date.now());
  const hasSubmittedRef = useRef(false);

  // Stable ref for answers so the timer effect never depends on answers state
  const answersRef = useRef(answers);
  useEffect(() => { answersRef.current = answers; }, [answers]);

  const currentUser = useMemo(
    () => JSON.parse(localStorage.getItem("current_user") || '{"name":"Guest Student"}'),
    []
  );

  const activeExam = useMemo(
    () => JSON.parse(sessionStorage.getItem("current_exam_data") || "null"),
    []
  );

  // Compute remaining time from the saved real start timestamp
  const [timeLeft, setTimeLeft] = useState(() => {
    const savedStart = sessionStorage.getItem("exam_start_time");
    const mins = parseInt(activeExam?.duration, 10);
    if (savedStart && mins > 0) {
      const elapsed = Math.floor((Date.now() - Number(savedStart)) / 1000);
      const remaining = mins * 60 - elapsed;
      return remaining > 0 ? remaining : 0;
    }
    return mins > 0 ? mins * 60 : 600;
  });

  // ── Session verification on mount ─────────────────────────────────────────
  useEffect(() => {
    async function checkSession() {
      // ── Case 1: Context already says InProgressState ──────────────────────
      // This happens when the student just clicked "Start Assessment" in
      // ExamStart — the context is already set, sessionStorage is already set,
      // no need to call /attempt again.
      if (state.getName() === "InProgressState") {
        if (!sessionStorage.getItem("exam_start_time")) {
          sessionStorage.setItem("exam_start_time", Date.now().toString());
        }
        setSessionStatus("active");
        return;
      }

      // ── Case 2: Context is NOT InProgressState (reload / new tab) ─────────
      // React context reset to IdleState. Ask the server (Redis) for truth.
      if (!activeExam?.id) {
        // No exam data in sessionStorage either → completely new device/session
        // Redirect to start page so student can re-enter exam code.
        setSessionStatus("none");
        return;
      }

      try {
        // /attempt is idempotent:
        //   InProgressState → { status: "in_progress", resumed: true }  ✅ resume
        //   SubmittedState  → 409                                        ✅ block
        //   IdleState       → { status: "started", resumed: false }      (edge case)
        const res = await examsAPI.startAttempt(activeExam.id);

        if (res.data.status === "in_progress" || res.data.status === "started") {
          if (!sessionStorage.getItem("exam_start_time")) {
            sessionStorage.setItem("exam_start_time", Date.now().toString());
          }
          startExam(); // sync React context back to InProgressState
          setSessionStatus("active");
        }
      } catch (err) {
        if (err.response?.status === 409) {
          setSessionStatus("submitted");
        } else {
          console.error("[ExamPage] Session check failed:", err.message);
          setSessionStatus("none");
        }
      }
    }

    checkSession();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // run once on mount only — state.getName() is captured via closure, that's intentional

  // ── Security incident logger ──────────────────────────────────────────────
  const logSecurityIncident = useCallback(async (type, details) => {
    console.warn(`[SECURITY] 1 ${type} — ${details}`);
    violationsRef.current.push({ violationType: type, details });

    // Show warning toast in the UI
    window.dispatchEvent(new CustomEvent("proctor-warning", {
      detail: { type, message: details },
    }));

    // Increment the policy counter — triggers auto-submit when limit is reached
    executePolicy({ type, message: details });

    const savedLogs = JSON.parse(localStorage.getItem("exam_logs") || "[]");
    localStorage.setItem("exam_logs", JSON.stringify([
      {
        id: Date.now(),
        username: currentUser.name,
        examTitle: activeExam?.title || "Assessment",
        type,
        details,
        timestamp: Date.now(),
      },
      ...savedLogs,
    ]));
    window.dispatchEvent(new Event("storage"));
console.warn(`[SECURITY] 2 ${type} — ${details}`);
    // Real-time API call to send the violation
    if (activeExam?.id) {
      console.warn(`[SECURITY] Reporting violation to server: ${type} — ${details}`);
        try {
      await examsAPI.reportViolation(activeExam.id, {
        violationType: type,
        details,
        timestamp: Date.now(),
      });
      console.log("Violation reported successfully");
    } catch (err) {
      console.error("Failed to send violation to server:", err);
    }
    }
  }, [currentUser, activeExam, executePolicy]);

  // ── Final submission ───────────────────────────────────────────────────────
  const handleFinalSubmit = useCallback(async (isAuto = false) => {
    if (!activeExam || hasSubmittedRef.current) return;
    hasSubmittedRef.current = true;

    const savedStart     = sessionStorage.getItem("exam_start_time");
    const timeTaken      = savedStart
      ? Math.round((Date.now() - Number(savedStart)) / 1000)
      : Math.round((Date.now() - startTimeRef.current) / 1000);
    const studentRoll    = localStorage.getItem("current_student_roll") || "";
    const currentAnswers = answersRef.current;

    const answersPayload = activeExam.questions.map((q) => {
      const selectedIndex = currentAnswers[q.id];
      let answerText = null;
      if (q.type === "paragraph") {
        answerText = currentAnswers[q.id] || null;
      } else if (selectedIndex !== undefined && q.options[selectedIndex] !== undefined) {
        answerText = q.type === "tf"
          ? (selectedIndex === 0 ? "True" : "False")
          : q.options[selectedIndex];
      }
      return { examQuestionId: q.id, answerText };
    });
    console.log("activeExam",activeExam);
    console.log("answersPayload",answersPayload);
    console.log("violationsRef.current",violationsRef.current);
    try {
      const res = await submissionsAPI.submit({
        examId:         activeExam.id,
        studentRoll,
        answers:        answersPayload,
        violations:     violationsRef.current,
        submissionType: isAuto ? "auto" : "manual",
        timeTaken,
      });

      localStorage.setItem("last_attempt_results", JSON.stringify({
        submissionId:         res.data.submissionId,
        examTitle:            activeExam.title,
        score:                res.data.percentage,
        passMark:             activeExam.pass_mark,
        audit:                res.data.audit.map((a) => ({
          question:           a.question,
          userAnswer:         a.userAnswer || "N/A",
          correctAnswer:      a.correctAnswer || "TBD",
          isCorrect:          a.isCorrect,
          needsManualGrading: a.needsManualGrading,
        })),
        studentName:          currentUser.name,
        date:                 new Date().toLocaleDateString(),
        violations:           violationsRef.current.length,
        violationLimit:       policy.limit,
        passed:               res.data.passed,
        showResultToStudent:  res.data.showResultToStudent,
        showCorrectAnswers:   res.data.showCorrectAnswers,
      }));
    } catch (err) {
      const errMsg = err.response?.data?.message || "Failed to submit to server.";
      localStorage.setItem("last_attempt_results", JSON.stringify({
        examTitle:           activeExam.title,
        score:               0,
        passMark:            activeExam.pass_mark,
        audit:               [],
        studentName:         currentUser.name,
        date:                new Date().toLocaleDateString(),
        violations:          violationsRef.current.length,
        violationLimit:      policy.limit,
        passed:              false,
        error:               errMsg,
        showResultToStudent: activeExam.show_result_to_student !== false,
        showCorrectAnswers:  activeExam.show_correct_answers   !== false,
      }));
    }

    sessionStorage.removeItem("exam_start_time");
    sessionStorage.removeItem("current_exam_data");

    // Only transition to CompletedState for manual/timer submits.
    // Policy violations already set AutoSubmittedState via the context —
    // calling submitExam() here would overwrite it with CompletedState,
    // causing ExamCompleted to miss the "Session Terminated" UI.
    if (state.getName() !== "AutoSubmittedState") {
      submitExam();
    }
    nav("/completed");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeExam, policy, currentUser, state, submitExam, nav]);

  // ── Proctoring listeners — only active once session is confirmed ───────────
  useEffect(() => {
    if (sessionStatus !== "active") return;
    const onVisibility = () => {
      if (document.hidden)
        logSecurityIncident("TAB_SWITCH", "User switched tabs or minimized browser.");
    };
    const onFullscreen = () => {
      if (!document.fullscreenElement)
        logSecurityIncident("FULLSCREEN_EXIT", "User exited full-screen mode.");
    };
    document.addEventListener("visibilitychange", onVisibility);
    document.addEventListener("fullscreenchange",  onFullscreen);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("fullscreenchange",  onFullscreen);
    };
  }, [sessionStatus, logSecurityIncident]);

  // ── Policy violation auto-submit ──────────────────────────────────────────
  // ExamContext transitions to AutoSubmittedState when the violation limit is
  // reached, but that only changes React state — it does NOT call the backend.
  // This effect detects that transition and triggers the actual submission.
  useEffect(() => {
    if (
      state.getName() === "AutoSubmittedState" &&
      sessionStatus === "active" &&
      !hasSubmittedRef.current
    ) {
      handleFinalSubmit(true);
    }
  }, [state, sessionStatus, handleFinalSubmit]);

  // ── Countdown timer — only starts once session is confirmed active ─────────
  useEffect(() => {
    if (sessionStatus !== "active") return;
    if (timeLeft <= 0) { handleFinalSubmit(true); return; }
    const timer = setInterval(() => setTimeLeft((p) => p - 1), 1000);
    return () => clearInterval(timer);
  }, [sessionStatus, timeLeft, handleFinalSubmit]);

  // ── Proctor warning toast ─────────────────────────────────────────────────
  useEffect(() => {
    const onWarn = (e) => {
      setLastWarning(e.detail);
      setTimeout(() => setLastWarning(null), 4000);
    };
    window.addEventListener("proctor-warning", onWarn);
    return () => window.removeEventListener("proctor-warning", onWarn);
  }, []);

  // ── Render guards ─────────────────────────────────────────────────────────
  if (sessionStatus === "checking") {
    return (
      <div style={loadingScreen}>
        <div style={loadingCard}>
          <div style={spinnerStyle}></div>
          <p style={loadingText}>Verifying your session...</p>
          <p style={loadingSubText}>Please wait while we restore your exam.</p>
        </div>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (sessionStatus === "submitted") return <Navigate to="/completed" />;
  if (sessionStatus === "none" || !activeExam) return <Navigate to="/student/start" />;

  return (
    <div style={pageContainer}>
      {lastWarning && (
        <div style={toastStyle}>
          <FiAlertTriangle size={24} color="#ef4444" />
          <div>
            <div style={{ fontWeight: "800", color: "#ef4444", fontSize: "0.9rem" }}>SECURITY PROTOCOL BREACH</div>
            <p style={{ margin: "4px 0 0 0", fontSize: "0.85rem", color: "#1e293b" }}>{lastWarning.message}</p>
          </div>
        </div>
      )}

      <nav style={navStyle}>
        <div style={navLeft}>
          <div style={examBadge}>Live Session</div>
          <h2 style={examTitle}>{activeExam.title}</h2>
          <div style={statusLabel}>
            <span style={pulseDot}></span>
            <FiShield size={14} /> AI Proctoring: {policy.name} · {currentUser.name}
          </div>
        </div>
        <div style={navRight}>
          <div style={timerContainer(timeLeft < 60)}>
            <FiClock size={20} />
            <span>{Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, "0")}</span>
          </div>
          <button onClick={() => handleFinalSubmit(false)} style={finishBtn}>
            <FiCheckCircle /> Finish Exam
          </button>
        </div>
      </nav>

      <main style={mainContent}>
        {activeExam.questions.map((q, idx) => (
          <div key={q.id} style={qCard}>
            <div style={qHeader}>
              <span style={qNumber}>QUESTION {idx + 1}</span>
              {answers[q.id] !== undefined && <span style={savedTag}>Saved</span>}
            </div>
            <p style={questionText}>{q.text}</p>

            <div style={optionsContainer}>
              {(q.type === "mcq" || q.type === "tf") ? (
                q.options.map((opt, i) => (
                  <label key={i} style={optStyle(answers[q.id] === i)}>
                    <div style={radioCircle(answers[q.id] === i)}>
                      {answers[q.id] === i && <div style={innerDot} />}
                    </div>
                    <input
                      type="radio"
                      name={q.id}
                      style={{ display: "none" }}
                      checked={answers[q.id] === i}
                      onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: i }))}
                    />
                    <span style={optText(answers[q.id] === i)}>{opt}</span>
                  </label>
                ))
              ) : (
                <textarea
                  style={txtStyle}
                  placeholder="Type your comprehensive answer here..."
                  value={answers[q.id] || ""}
                  onChange={(e) =>
                    setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                  }
                />
              )}
            </div>
          </div>
        ))}
      </main>

      <style>{`
        @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
      `}</style>
    </div>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const loadingScreen   = { display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh", background: "#f8fafc", fontFamily: "'Inter', sans-serif" };
const loadingCard     = { textAlign: "center", padding: "50px", background: "#fff", borderRadius: "24px", border: "1px solid #e2e8f0", boxShadow: "0 10px 30px rgba(0,0,0,0.05)" };
const spinnerStyle    = { width: "48px", height: "48px", border: "4px solid #e2e8f0", borderTop: "4px solid #1e40af", borderRadius: "50%", animation: "spin 0.8s linear infinite", margin: "0 auto 20px" };
const loadingText     = { fontSize: "1.1rem", fontWeight: "700", color: "#1e293b", margin: "0 0 8px" };
const loadingSubText  = { fontSize: "0.85rem", color: "#94a3b8", margin: 0 };
const pageContainer   = { background: "#f8fafc", minHeight: "100vh", fontFamily: "'Inter', sans-serif", paddingBottom: "100px" };
const navStyle        = { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0 60px", height: "90px", background: "rgba(255,255,255,0.9)", backdropFilter: "blur(10px)", borderBottom: "1px solid #e2e8f0", color: "#1e293b", position: "sticky", top: 0, zIndex: 1000 };
const navLeft         = { display: "flex", flexDirection: "column", gap: "2px" };
const examBadge       = { background: "#eff6ff", color: "#1e40af", padding: "2px 8px", borderRadius: "6px", fontSize: "0.65rem", fontWeight: "800", textTransform: "uppercase", width: "fit-content" };
const examTitle       = { margin: 0, fontSize: "1.25rem", fontWeight: "800", color: "#1e40af" };
const navRight        = { display: "flex", alignItems: "center", gap: "24px" };
const timerContainer  = (urgent) => ({ display: "flex", alignItems: "center", gap: "10px", background: urgent ? "#fef2f2" : "#f8fafc", padding: "10px 18px", borderRadius: "12px", color: urgent ? "#ef4444" : "#1e40af", fontWeight: "800", fontSize: "1.2rem", border: urgent ? "1px solid #fee2e2" : "1px solid #e2e8f0" });
const finishBtn       = { background: "#1e40af", color: "#fff", border: "none", padding: "12px 24px", borderRadius: "12px", fontWeight: "800", cursor: "pointer", display: "flex", alignItems: "center", gap: "8px", boxShadow: "0 10px 15px -3px rgba(30,64,175,0.3)", transition: "0.2s" };
const statusLabel     = { color: "#64748b", fontSize: "0.75rem", display: "flex", alignItems: "center", gap: "8px", fontWeight: "600" };
const pulseDot        = { width: "8px", height: "8px", background: "#10b981", borderRadius: "50%", animation: "pulse 1.5s infinite" };
const mainContent     = { maxWidth: "800px", margin: "50px auto", padding: "0 20px" };
const qCard           = { background: "#fff", padding: "40px", borderRadius: "24px", border: "1px solid #e2e8f0", marginBottom: "40px", boxShadow: "0 4px 6px -1px rgba(0,0,0,0.02), 0 10px 15px -3px rgba(0,0,0,0.03)" };
const qHeader         = { display: "flex", justifyContent: "space-between", marginBottom: "15px" };
const qNumber         = { fontSize: "0.75rem", fontWeight: "800", color: "#94a3b8", letterSpacing: "1px" };
const savedTag        = { fontSize: "0.7rem", color: "#10b981", fontWeight: "700" };
const questionText    = { fontSize: "1.2rem", color: "#1e293b", fontWeight: "700", lineHeight: "1.6" };
const optionsContainer = { display: "flex", flexDirection: "column", gap: "14px", marginTop: "30px" };
const optStyle        = (act) => ({ display: "flex", alignItems: "center", padding: "18px 24px", border: act ? "2px solid #1e40af" : "1px solid #e2e8f0", borderRadius: "16px", background: act ? "#eff6ff" : "#fff", cursor: "pointer", transition: "0.2s cubic-bezier(0.4,0,0.2,1)", gap: "15px" });
const radioCircle     = (sel) => ({ width: "20px", height: "20px", borderRadius: "50%", border: `2px solid ${sel ? "#1e40af" : "#cbd5e1"}`, display: "flex", justifyContent: "center", alignItems: "center", background: "#fff" });
const innerDot        = { width: "10px", height: "10px", borderRadius: "50%", background: "#1e40af" };
const optText         = (act) => ({ fontSize: "1rem", fontWeight: act ? "700" : "500", color: act ? "#1e40af" : "#475569" });
const txtStyle        = { width: "100%", minHeight: "200px", padding: "25px", borderRadius: "18px", border: "1px solid #e2e8f0", fontSize: "1.05rem", outline: "none", background: "#fcfcfc", color: "#1e293b", lineHeight: "1.6", boxSizing: "border-box" };
const toastStyle      = { position: "fixed", top: "110px", right: "30px", background: "#fff", borderLeft: "6px solid #ef4444", padding: "20px 25px", borderRadius: "16px", zIndex: 2000, boxShadow: "0 25px 50px -12px rgba(0,0,0,0.15)", width: "350px", display: "flex", gap: "15px", alignItems: "center" };