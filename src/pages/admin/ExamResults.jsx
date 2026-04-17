import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { examsAPI, submissionsAPI } from "../../services/api";
import {
  FiChevronLeft, FiUser, FiAlertTriangle, FiCheckCircle, FiXCircle,
  FiClock, FiAward, FiBarChart2, FiChevronDown, FiChevronUp
} from "react-icons/fi";

export default function ExamResults() {
  const { examId } = useParams();
  const nav = useNavigate();
  const [exam, setExam] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedId, setExpandedId] = useState(null);
  const [detailData, setDetailData] = useState({});

  useEffect(() => {
    const load = async () => {
      try {
        const [examRes, subsRes] = await Promise.all([
          examsAPI.getById(examId),
          examsAPI.getResults(examId),
        ]);
        setExam(examRes.data);
        setSubmissions(subsRes.data);
      } catch (err) {
        setError(err.response?.data?.error || "Failed to load results");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [examId]);

  const toggleExpand = async (subId) => {
    if (expandedId === subId) { setExpandedId(null); return; }
    setExpandedId(subId);
    if (!detailData[subId]) {
      try {
        const res = await submissionsAPI.getById(subId);
        setDetailData((prev) => ({ ...prev, [subId]: res.data }));
      } catch { }
    }
  };

  const passCount = submissions.filter((s) => s.passed).length;
  const avgScore = submissions.length
    ? Math.round(submissions.reduce((sum, s) => sum + Number(s.percentage), 0) / submissions.length)
    : 0;

  if (loading) return <div style={loadingWrap}>Loading results...</div>;
  if (error) return <div style={errorWrap}>{error}</div>;

  return (
    <div style={wrapper}>
      <header style={header}>
        <div style={headerLeft}>
          <button onClick={() => nav("/admin/dashboard")} style={backBtn}>
            <FiChevronLeft /> Dashboard
          </button>
          <div style={divider} />
          <div>
            <h2 style={title}>{exam?.title}</h2>
            <span style={codeTag}>Code: {exam?.exam_code}</span>
          </div>
        </div>
      </header>

      {/* Stats */}
      <div style={statsRow}>
        <div style={statCard}>
          <span style={statLabel}>Total Attempts</span>
          <span style={statVal}>{submissions.length}</span>
        </div>
        <div style={statCard}>
          <span style={statLabel}>Passed</span>
          <span style={{ ...statVal, color: "#10b981" }}>{passCount}</span>
        </div>
        <div style={statCard}>
          <span style={statLabel}>Failed</span>
          <span style={{ ...statVal, color: "#ef4444" }}>{submissions.length - passCount}</span>
        </div>
        <div style={statCard}>
          <span style={statLabel}>Avg Score</span>
          <span style={{ ...statVal, color: "#1e40af" }}>{avgScore}%</span>
        </div>
        <div style={statCard}>
          <span style={statLabel}>Pass Mark</span>
          <span style={statVal}>{exam?.pass_mark}%</span>
        </div>
      </div>

      {/* Submissions Table */}
      <div style={content}>
        <h3 style={sectionTitle}><FiBarChart2 /> Student Results</h3>

        {submissions.length === 0 ? (
          <p style={emptyText}>No submissions yet for this exam.</p>
        ) : (
          <div style={tableWrap}>
            {submissions.map((sub) => {
              const detail = detailData[sub.id];
              return (
                <div key={sub.id} style={subCard}>
                  <div style={subRow}>
                    <div style={studentInfo}>
                      <div style={avatar}><FiUser /></div>
                      <div>
                        <div style={studentName}>{sub.student_name}</div>
                        <div style={studentMeta}>
                          {sub.student_roll && <span>Roll: {sub.student_roll} · </span>}
                          <span>{sub.student_email}</span>
                        </div>
                      </div>
                    </div>

                    <div style={subStats}>
                      <div style={scoreBadge(sub.passed)}>
                        {sub.passed ? <FiCheckCircle /> : <FiXCircle />}
                        <span>{sub.score}/{sub.total_marks}</span>
                        <span style={{ opacity: 0.7, fontSize: "0.75rem" }}>({Number(sub.percentage).toFixed(1)}%)</span>
                      </div>
                      {sub.violations_count > 0 && (
                        <div style={violBadge}>
                          <FiAlertTriangle size={12} />
                          {sub.violations_count} flag{sub.violations_count > 1 ? "s" : ""}
                        </div>
                      )}
                      <span style={typeTag(sub.submission_type)}>{sub.submission_type}</span>
                      <span style={timeMeta}>
                        <FiClock size={12} /> {Math.floor(sub.time_taken / 60)}m
                      </span>
                      <button
                        onClick={() => toggleExpand(sub.id)}
                        style={expandBtn}
                      >
                        {expandedId === sub.id ? <FiChevronUp /> : <FiChevronDown />}
                      </button>
                    </div>
                  </div>

                  {/* Expanded Audit */}
                  {expandedId === sub.id && detail && (
                    <div style={auditPanel}>
                      <h4 style={auditTitle}>Performance Audit</h4>
                      <div style={auditList}>
                        {detail.answers_json?.map((a, i) => (
                          <div key={i} style={auditRow(a.isCorrect)}>
                            <div style={auditLeft}>
                              <span style={qIdx}>Q{i + 1}</span>
                              <div>
                                <div style={qText}>{a.question}</div>
                                <div style={ansLine}>
                                  Answer: <strong>{a.userAnswer || "—"}</strong>
                                  {a.needsManualGrading
                                    ? " · Needs manual grading"
                                    : a.isCorrect
                                      ? " · Correct"
                                      : ` · Correct: ${a.correctAnswer}`}
                                </div>
                              </div>
                            </div>
                            <span style={marksBadge(a.isCorrect)}>
                              {a.marksObtained}/{a.totalMarks}
                            </span>
                          </div>
                        ))}
                      </div>

                      {detail.violations?.length > 0 && (
                        <div style={{ marginTop: "16px" }}>
                          <h5 style={{ margin: "0 0 8px", color: "#ef4444", fontSize: "0.75rem", fontWeight: "800", textTransform: "uppercase" }}>
                            Security Violations
                          </h5>
                          {detail.violations.map((v, i) => (
                            <div key={i} style={violRow}>
                              <FiAlertTriangle color="#ef4444" size={12} />
                              <span style={{ fontSize: "0.8rem", color: "#1e293b", fontWeight: "600" }}>
                                {v.violation_type.replace(/_/g, " ")}
                              </span>
                              {v.details && <span style={{ fontSize: "0.75rem", color: "#64748b" }}>— {v.details}</span>}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────
const loadingWrap = { display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", color: "#64748b" };
const errorWrap = { ...loadingWrap, color: "#ef4444" };
const wrapper = { minHeight: "100vh", background: "#f8fafc", fontFamily: "Inter, sans-serif", paddingBottom: "60px" };
const header = { display: "flex", justifyContent: "space-between", alignItems: "center", background: "#fff", padding: "0 40px", height: "72px", borderBottom: "1px solid #e2e8f0", position: "sticky", top: 0, zIndex: 10 };
const headerLeft = { display: "flex", alignItems: "center", gap: "20px" };
const backBtn = { background: "none", border: "none", color: "#64748b", cursor: "pointer", display: "flex", alignItems: "center", gap: "6px", fontWeight: "600", fontSize: "0.9rem" };
const divider = { height: "28px", width: "1px", background: "#e2e8f0" };
const title = { margin: 0, fontSize: "1rem", fontWeight: "800", color: "#0f172a" };
const codeTag = { fontSize: "0.75rem", color: "#3b82f6", fontWeight: "700" };
const statsRow = { display: "flex", gap: "20px", padding: "24px 40px", flexWrap: "wrap" };
const statCard = { background: "#fff", borderRadius: "14px", border: "1px solid #e2e8f0", padding: "16px 24px", display: "flex", flexDirection: "column", gap: "4px", flex: 1, minWidth: "100px" };
const statLabel = { fontSize: "0.65rem", color: "#94a3b8", fontWeight: "800", textTransform: "uppercase" };
const statVal = { fontSize: "1.6rem", fontWeight: "900", color: "#1e293b" };
const content = {
  width: "100%",
  padding: "0 40px",
  boxSizing: "border-box",
};
const sectionTitle = { fontSize: "0.8rem", fontWeight: "800", color: "#1e40af", textTransform: "uppercase", letterSpacing: "1px", display: "flex", alignItems: "center", gap: "8px", marginBottom: "20px" };
const emptyText = { textAlign: "center", color: "#94a3b8", padding: "40px" };
const tableWrap = { display: "flex", flexDirection: "column", gap: "12px" };
const subCard = { background: "#fff", borderRadius: "16px", border: "1px solid #e2e8f0", overflow: "hidden" };
const subRow = { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "18px 20px" };
const studentInfo = { display: "flex", alignItems: "center", gap: "14px" };
const avatar = { width: "38px", height: "38px", borderRadius: "50%", background: "#f1f5f9", display: "flex", alignItems: "center", justifyContent: "center", color: "#64748b" };
const studentName = { fontWeight: "700", color: "#1e293b", fontSize: "0.95rem" };
const studentMeta = { fontSize: "0.75rem", color: "#94a3b8", marginTop: "2px" };
const subStats = { display: "flex", alignItems: "center", gap: "12px" };
const scoreBadge = (passed) => ({ display: "flex", alignItems: "center", gap: "5px", padding: "6px 14px", borderRadius: "20px", background: passed ? "#f0fdf4" : "#fef2f2", color: passed ? "#16a34a" : "#ef4444", fontWeight: "800", fontSize: "0.85rem" });
const violBadge = { display: "flex", alignItems: "center", gap: "4px", padding: "4px 10px", borderRadius: "20px", background: "#fff7ed", color: "#d97706", fontSize: "0.75rem", fontWeight: "700" };
const typeTag = (t) => ({ padding: "4px 10px", borderRadius: "20px", fontSize: "0.65rem", fontWeight: "800", textTransform: "uppercase", background: t === "auto" ? "#fef2f2" : "#f0fdf4", color: t === "auto" ? "#ef4444" : "#16a34a" });
const timeMeta = { display: "flex", alignItems: "center", gap: "4px", fontSize: "0.75rem", color: "#94a3b8" };
const expandBtn = { background: "#f1f5f9", border: "none", cursor: "pointer", padding: "6px 10px", borderRadius: "8px", color: "#475569" };
const auditPanel = { padding: "20px", borderTop: "1px solid #f1f5f9", background: "#fafafa" };
const auditTitle = { fontSize: "0.75rem", fontWeight: "800", color: "#64748b", textTransform: "uppercase", margin: "0 0 12px" };
const auditList = { display: "flex", flexDirection: "column", gap: "8px" };
const auditRow = (correct) => ({ display: "flex", justifyContent: "space-between", alignItems: "flex-start", padding: "12px 16px", borderRadius: "10px", background: correct ? "#f0fdf4" : correct === false ? "#fef2f2" : "#f8fafc" });
const auditLeft = { display: "flex", gap: "12px", flex: 1 };
const qIdx = { fontSize: "0.7rem", fontWeight: "900", color: "#94a3b8", minWidth: "24px", paddingTop: "2px" };
const qText = { fontSize: "0.85rem", fontWeight: "600", color: "#1e293b" };
const ansLine = { fontSize: "0.75rem", color: "#64748b", marginTop: "4px" };
const marksBadge = (correct) => ({ fontSize: "0.75rem", fontWeight: "800", padding: "3px 10px", borderRadius: "20px", background: correct ? "#dcfce7" : correct === false ? "#fee2e2" : "#f1f5f9", color: correct ? "#16a34a" : correct === false ? "#dc2626" : "#64748b", whiteSpace: "nowrap" });
const violRow = { display: "flex", alignItems: "center", gap: "8px", padding: "6px 0" };
