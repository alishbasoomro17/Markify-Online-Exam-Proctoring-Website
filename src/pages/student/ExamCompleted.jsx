import React, { useState, useEffect } from "react";
import { useExam } from "../../context/ExamContext";
import { useNavigate } from "react-router-dom";
import { FiCheckCircle, FiXCircle, FiDownload, FiBarChart2, FiShield, FiAward, FiHome } from "react-icons/fi";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";

export default function ExamCompleted() {
  const { state } = useExam();
  const nav = useNavigate();
  const [showResults, setShowResults] = useState(false);
  const [data, setData] = useState(null);
  const [botMessage, setBotMessage] = useState("Analyzing your performance...");

  useEffect(() => {
    const savedResults = localStorage.getItem("last_attempt_results");
    if (savedResults) {
      const parsedData = JSON.parse(savedResults);
      setData(parsedData);

      if (state.getName() === "AutoSubmittedState") {
        setBotMessage("Security breach detected. The session was terminated.");
      } else if (parsedData.score >= 80) {
        setBotMessage(`Whoa! ${parsedData.score}%? You're a genius!`);
      } else if (parsedData.error) {
        setBotMessage("There was a network issue, but your answers were saved locally.");
      } else {
        setBotMessage("Assessment complete. Your results have been recorded!");
      }
    }
  }, [state]);

  const isTerminated = state.getName() === "AutoSubmittedState";

  const generateCertificate = () => {
    const certificate = document.getElementById("certificate");
    certificate.style.display = "flex";
    html2canvas(certificate, { scale: 2, useCORS: true }).then((canvas) => {
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("landscape", "pt", "a4");
      pdf.addImage(imgData, "PNG", 0, 0, pdf.internal.pageSize.getWidth(), pdf.internal.pageSize.getHeight());
      pdf.save(`${data?.examTitle || "Exam"}_Certificate.pdf`);
      certificate.style.display = "none";
    });
  };

  if (!data) return <div style={pageWrapper}>Loading results...</div>;

  return (
    <div style={pageWrapper}>
      <div style={bgBlur1}></div>
      <div style={bgBlur2}></div>

      {/* Marky Bot */}
      <div style={botContainerTop}>
        <div style={botBodySmall}>
          <div style={botHeadSmall}>
            <div style={botEyeSmall}></div>
            <div style={botEyeSmall}></div>
          </div>
          <div style={botAntennaSmall}></div>
        </div>
        <div style={speechBubbleSide}>
          {botMessage}
          <div style={bubbleArrowLeft}></div>
        </div>
      </div>

      <div style={cardStyle}>
        <div style={iconHeader}>
          {isTerminated ? (
            <div style={failIconWrapper}><FiXCircle size={50} /></div>
          ) : (
            <div style={successIconWrapper}><FiAward size={50} /></div>
          )}
        </div>

        <h1 style={titleStyle}>
          {isTerminated ? "Session Terminated" : "Exam Complete"}
        </h1>
        <p style={subtitleStyle}>
          {isTerminated
            ? "Your assessment was automatically submitted due to policy violations."
            : `Well done, ${data.studentName}! Your results have been recorded.`}
        </p>

        {data.error && (
          <div style={errorNote}>⚠ {data.error}</div>
        )}

        <div style={statsGrid}>
          <div style={statBox}>
            <span style={statLabel}>Final Score</span>
            {data.showResultToStudent === false ? (
              <div style={{ ...statValue, color: "#64748b" }}>—</div>
            ) : (
              <>
                <div style={{ ...statValue, color: isTerminated ? "#ef4444" : data.score >= (data.passMark || 50) ? "#10b981" : "#ef4444" }}>
                  {isTerminated ? "0%" : `${data.score}%`}
                </div>
                {!isTerminated && (
                  <div style={{ fontSize: "0.7rem", color: data.passed ? "#10b981" : "#ef4444", fontWeight: "700", marginTop: "4px" }}>
                    {data.passed ? "PASSED" : "FAILED"}
                  </div>
                )}
              </>
            )}
          </div>
          <div style={statBox}>
            <span style={statLabel}>Security Flags</span>
            <div style={{ ...statValue, color: data.violations > 0 ? "#ef4444" : "#10b981" }}>
              {data.violations === 0 ? "None" : `${data.violations}`}
            </div>
          </div>
        </div>

        <div style={buttonGroup}>
          {data.showResultToStudent !== false && (
            <button style={btnResults} onClick={() => setShowResults(!showResults)}>
              <FiBarChart2 /> {showResults ? "Hide Audit" : "View Performance Audit"}
            </button>
          )}
          {!isTerminated && data.showResultToStudent !== false && data.score >= (data.passMark || 50) && (
            <button style={btnDownload} onClick={generateCertificate}>
              <FiDownload /> Certificate
            </button>
          )}
          <button style={btnHome} onClick={() => nav("/student/start")}>
            <FiHome /> New Exam
          </button>
        </div>

        {showResults && data.audit && (
          <div style={resultsContainer}>
            <h3 style={auditTitle}>Performance Audit</h3>
            <div style={auditList}>
              {data.audit.map((r, i) => (
                <div key={i} style={resultItem(r.isCorrect)}>
                  <div style={{ flex: 1 }}>
                    <div style={qText}>{r.question}</div>
                    <div style={ansText}>
                      Your answer: <strong>{r.userAnswer || "N/A"}</strong>
                      {!r.needsManualGrading && data.showCorrectAnswers !== false && r.correctAnswer && r.correctAnswer !== "TBD" && (
                        <> · Correct: <strong>{r.correctAnswer}</strong></>
                      )}
                    </div>
                  </div>
                  <div style={badge(r.isCorrect)}>
                    {r.needsManualGrading ? "MANUAL" : r.isCorrect ? "PASS" : "FAIL"}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Hidden Certificate Template */}
        <div id="certificate" style={hiddenCertStyle}>
          <div style={certBorder}>
            <FiShield size={60} color="#1e40af" style={{ marginBottom: "20px" }} />
            <h1 style={{ fontSize: "32pt", color: "#1e293b", margin: "0" }}>CERTIFICATE OF COMPLETION</h1>
            <p style={{ fontSize: "16pt", fontStyle: "italic", margin: "15pt 0" }}>This is to certify that</p>
            <h2 style={{ fontSize: "32pt", color: "#1e40af", borderBottom: "3px solid #1e40af", display: "inline-block" }}>{data.studentName}</h2>
            <p style={{ fontSize: "16pt", marginTop: "15pt" }}>has successfully completed the assessment for</p>
            <h3 style={{ fontSize: "22pt" }}>{data.examTitle}</h3>
            <div style={{ marginTop: "25pt", fontSize: "12pt", color: "#888" }}>Date: {data.date} | Score: {data.score}%</div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes slideIn { from { opacity: 0; transform: translateX(50px); } to { opacity: 1; transform: translateX(0); } }
        @keyframes float { 0% { transform: translateY(0px); } 50% { transform: translateY(-8px); } 100% { transform: translateY(0px); } }
      `}</style>
    </div>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────
const botContainerTop = { position: "fixed", top: "40px", right: "40px", zIndex: 1100, display: "flex", alignItems: "center", gap: "15px", animation: "slideIn 0.8s ease-out, float 3s ease-in-out infinite" };
const botBodySmall = { width: "50px", height: "42px", background: "#1e40af", borderRadius: "14px 14px 20px 20px", position: "relative", borderBottom: "3px solid #1e3a8a", flexShrink: 0 };
const botHeadSmall = { width: "36px", height: "20px", background: "#fff", borderRadius: "8px", margin: "8px auto", display: "flex", justifyContent: "space-evenly", alignItems: "center" };
const botEyeSmall = { width: "6px", height: "6px", background: "#1e40af", borderRadius: "50%" };
const botAntennaSmall = { width: "3px", height: "8px", background: "#1e40af", position: "absolute", top: "-8px", left: "50%", transform: "translateX(-50%)", borderRadius: "2px" };
const speechBubbleSide = { background: "#1e40af", color: "#fff", padding: "12px 18px", borderRadius: "16px", fontSize: "0.85rem", fontWeight: "600", maxWidth: "200px", boxShadow: "0 10px 25px rgba(30, 64, 175, 0.15)", position: "relative" };
const bubbleArrowLeft = { position: "absolute", left: "-8px", top: "50%", transform: "translateY(-50%)", width: "0", height: "0", borderTop: "8px solid transparent", borderBottom: "8px solid transparent", borderRight: "10px solid #1e40af" };

const pageWrapper = { display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh", backgroundColor: "#f8fafc", padding: "40px", fontFamily: "'Inter', sans-serif", position: "relative", overflow: "hidden" };
const bgBlur1 = { position: "absolute", width: "600px", height: "600px", background: "radial-gradient(circle, rgba(30, 64, 175, 0.04) 0%, transparent 70%)", top: "-200px", left: "-200px" };
const bgBlur2 = { position: "absolute", width: "600px", height: "600px", background: "radial-gradient(circle, rgba(16, 185, 129, 0.04) 0%, transparent 70%)", bottom: "-200px", right: "-200px" };
const cardStyle = { backgroundColor: "rgba(255, 255, 255, 0.9)", backdropFilter: "blur(10px)", padding: "50px", borderRadius: "32px", boxShadow: "0 25px 50px -12px rgba(30, 64, 175, 0.08)", maxWidth: "700px", width: "100%", textAlign: "center", border: "1px solid #fff", zIndex: 1 };
const iconHeader = { marginBottom: "25px", display: "flex", justifyContent: "center" };
const successIconWrapper = { width: "90px", height: "90px", borderRadius: "25px", background: "#ecfdf5", color: "#10b981", display: "flex", alignItems: "center", justifyContent: "center" };
const failIconWrapper = { width: "90px", height: "90px", borderRadius: "25px", background: "#fef2f2", color: "#ef4444", display: "flex", alignItems: "center", justifyContent: "center" };
const titleStyle = { fontSize: "2.2rem", fontWeight: "900", color: "#1e293b", margin: "0 0 10px 0" };
const subtitleStyle = { color: "#64748b", marginBottom: "25px", fontSize: "1rem" };
const errorNote = { background: "#fff7ed", border: "1px solid #fed7aa", color: "#c2410c", padding: "10px 16px", borderRadius: "10px", fontSize: "0.85rem", marginBottom: "20px" };
const statsGrid = { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "15px", marginBottom: "35px" };
const statBox = { padding: "20px", background: "#fff", borderRadius: "20px", border: "1px solid #e2e8f0" };
const statLabel = { fontSize: "0.7rem", color: "#94a3b8", textTransform: "uppercase", fontWeight: "800", display: "block" };
const statValue = { fontSize: "1.6rem", fontWeight: "900", marginTop: "5px" };
const buttonGroup = { display: "flex", justifyContent: "center", gap: "12px", flexWrap: "wrap" };
const btnBase = { display: "flex", alignItems: "center", gap: "8px", padding: "12px 20px", borderRadius: "12px", fontWeight: "800", cursor: "pointer", border: "none", transition: "0.2s", fontSize: "0.85rem" };
const btnResults = { ...btnBase, backgroundColor: "#eff6ff", color: "#1e40af" };
const btnDownload = { ...btnBase, backgroundColor: "#1e40af", color: "#fff" };
const btnHome = { ...btnBase, backgroundColor: "#f1f5f9", color: "#475569" };
const resultsContainer = { marginTop: "40px", animation: "fadeIn 0.4s ease" };
const auditTitle = { fontSize: "1.1rem", fontWeight: "800", textAlign: "left", marginBottom: "15px", color: "#1e293b" };
const auditList = { display: "flex", flexDirection: "column", gap: "10px" };
const resultItem = (correct) => ({ display: "flex", alignItems: "center", padding: "16px", borderRadius: "14px", backgroundColor: correct === null ? "#f8fafc" : correct ? "#f0fdf4" : "#fef2f2", textAlign: "left" });
const qText = { fontWeight: "700", color: "#1e293b", fontSize: "0.9rem" };
const ansText = { fontSize: "0.8rem", color: "#64748b", marginTop: "4px" };
const badge = (correct) => ({ fontSize: "0.65rem", fontWeight: "900", padding: "4px 10px", borderRadius: "6px", background: correct === null ? "#f1f5f9" : correct ? "#10b981" : "#ef4444", color: correct === null ? "#64748b" : "#fff", whiteSpace: "nowrap", marginLeft: "12px" });
const hiddenCertStyle = { display: "none", position: "fixed", left: "-9999px", top: "0", width: "842pt", height: "595pt", backgroundColor: "#fff", flexDirection: "column", justifyContent: "center", alignItems: "center" };
const certBorder = { border: "20pt solid #f8fafc", outline: "1px solid #1e40af", padding: "40pt", width: "90%", height: "85%", textAlign: "center", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center" };
