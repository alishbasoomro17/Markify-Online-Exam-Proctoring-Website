import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { examsAPI } from "../../services/api";
import { useToast } from "../../context/ToastContext";
import {
  FiPlus, FiActivity, FiUsers, FiBookOpen, FiTrash2,
  FiExternalLink, FiClock, FiAward,
  FiDatabase, FiCopy, FiLogOut
} from "react-icons/fi";

export default function AdminDashboard() {
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const nav = useNavigate();

  const { show: toast } = useToast();
  const currentUser = JSON.parse(localStorage.getItem("current_user") || "{}");

  const loadExams = async () => {
    try {
      const res = await examsAPI.getAll();
      setExams(res.data);
    } catch (err) {
      if (err.response?.status === 401) {
        nav("/admin/login");
      } else {
        setError(err.response?.data?.error || "Failed to load exams");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadExams(); }, []);

  const deleteExam = async (id) => {
    if (!window.confirm("Delete this exam and all associated results?")) return;
    try {
      await examsAPI.remove(id);
      setExams(exams.filter(e => e.id !== id));
      toast("Exam deleted successfully.", "success");
    } catch (err) {
      toast(err.response?.data?.error || "Failed to delete exam", "error");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("auth_token");
    localStorage.removeItem("current_user");
    nav("/admin/login");
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast("Copied to clipboard.", "success");
  };

  const totalAttempts = exams.reduce((sum, e) => sum + (Number(e.attempt_count) || 0), 0);

  return (
    <div style={dashWrapper}>
      <div style={bgBlur1}></div>
      <div style={bgBlur2}></div>

      <header style={headerStyle}>
        <div>
          <h1 style={mainTitle}>Markify Command Center</h1>
          <p style={subTitle}>
            Welcome, <strong>{currentUser.name}</strong> ·{" "}
            <span style={{ color: "#10b981", fontWeight: "600" }}>● Active Monitoring</span>
          </p>
        </div>
        <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
          <button onClick={() => nav("/admin/questions")} style={bankBtn}>
            <FiDatabase /> Question Bank
          </button>
          <button onClick={() => nav("/admin/create")} style={createBtn}>
            <FiPlus /> New Assessment
          </button>
          <button onClick={handleLogout} style={logoutBtn} title="Logout">
            <FiLogOut />
          </button>
        </div>
      </header>

      {error && <div style={errorBanner}>{error}</div>}

      {/* Stats Overview */}
      <div style={statsGrid}>
        <div style={glassStatCard}>
          <div style={{ ...iconBox, background: "#eff6ff" }}><FiBookOpen color="#3b82f6" /></div>
          <div><h3 style={statNum}>{exams.length}</h3><p style={statLabel}>Exams Created</p></div>
        </div>
        <div style={glassStatCard}>
          <div style={{ ...iconBox, background: "#ecfdf5" }}><FiUsers color="#10b981" /></div>
          <div><h3 style={statNum}>{totalAttempts}</h3><p style={statLabel}>Total Attempts</p></div>
        </div>
        <div style={glassStatCard}>
          <div style={{ ...iconBox, background: "#fef2f2" }}><FiActivity color="#ef4444" /></div>
          <div><h3 style={statNum}>{exams.filter(e => e.is_active).length}</h3><p style={statLabel}>Active Exams</p></div>
        </div>
      </div>

      {/* Exam List */}
      <div style={contentGrid}>
        <div style={{ ...glassSection, flex: 2 }}>
          <h2 style={sectionTitle}>Assessment Monitor</h2>
          {loading ? (
            <p style={emptyText}>Loading exams...</p>
          ) : exams.length === 0 ? (
            <p style={emptyText}>No assessments found. Create your first exam!</p>
          ) : (
            <div style={tableWrapScroll}>
              <table style={tableStyle}>
                <thead>
                  <tr>
                    <th style={thStyle}>Exam</th>
                    <th style={thStyle}>Code</th>
                    <th style={thStyle}>Passcode</th>
                    <th style={thStyle}><FiClock size={12} /> Duration</th>
                    <th style={thStyle}>Questions</th>
                    <th style={thStyle}>Attempts</th>
                    <th style={thStyle}>Policy</th>
                    <th style={thStyle}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {exams.map(exam => (
                    <tr key={exam.id} style={trStyle}>
                      <td style={tdStyle}><strong>{exam.title}</strong></td>
                      <td style={tdStyle}>
                        <span style={codeBadge}>{exam.exam_code}</span>
                        <button style={copyIconBtn} onClick={() => copyToClipboard(exam.exam_code)} title="Copy code">
                          <FiCopy size={11} />
                        </button>
                      </td>
                      <td style={tdStyle}>
                        {exam.passcode ? (
                          <>
                            <span style={passcodeBadge}>{exam.passcode}</span>
                            <button style={copyIconBtn} onClick={() => copyToClipboard(exam.passcode)} title="Copy passcode">
                              <FiCopy size={11} />
                            </button>
                          </>
                        ) : (
                          <span style={{ color: "#94a3b8", fontSize: "0.75rem" }}>None</span>
                        )}
                      </td>
                      <td style={tdStyle}>{exam.duration} min</td>
                      <td style={tdStyle}>{exam.question_count || 0}</td>
                      <td style={tdStyle}>{exam.attempt_count || 0}</td>
                      <td style={tdStyle}>
                        <span style={policyTag(exam.proctoring_policy)}>
                          {exam.proctoring_policy}
                        </span>
                      </td>
                      <td style={tdStyle}>
                        <button
                          style={iconBtn}
                          onClick={() => nav(`/admin/results/${exam.id}`)}
                          title="View Results"
                        >
                          <FiExternalLink />
                        </button>
                        <button
                          style={deleteBtn}
                          onClick={() => deleteExam(exam.id)}
                          title="Delete"
                        >
                          <FiTrash2 />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Leaderboard across all exams */}
        <div style={{ ...glassSection, flex: 1 }}>
          <h2 style={sectionTitle}><FiAward /> Top Performers</h2>
          <p style={{ fontSize: "0.75rem", color: "#94a3b8", margin: "0 0 16px" }}>
            View per-exam results by clicking <FiExternalLink size={11} /> on each exam.
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {exams.map((exam, i) => (
              <div key={exam.id} style={examCard} onClick={() => nav(`/admin/results/${exam.id}`)}>
                <div style={examCardTitle}>{exam.title}</div>
                <div style={examCardMeta}>
                  <span>{exam.attempt_count || 0} attempts</span>
                  <span style={examCodeSmall}>{exam.exam_code}</span>
                </div>
              </div>
            ))}
            {exams.length === 0 && <p style={emptyText}>No exams yet.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────
const dashWrapper = { padding: "40px", minHeight: "100vh", background: "#f8fafc", fontFamily: "'Inter', sans-serif", position: "relative", overflow: "hidden" };
const bgBlur1 = { position: "absolute", width: "400px", height: "400px", background: "radial-gradient(circle, rgba(59, 130, 246, 0.05) 0%, transparent 70%)", top: "-100px", right: "-100px" };
const bgBlur2 = { position: "absolute", width: "600px", height: "600px", background: "radial-gradient(circle, rgba(99, 102, 241, 0.03) 0%, transparent 70%)", bottom: "-200px", left: "-100px" };
const headerStyle = { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "40px", position: "relative", zIndex: 1 };
const mainTitle = { margin: 0, fontSize: "1.7rem", fontWeight: "800", color: "#0f172a" };
const subTitle = { margin: 0, color: "#64748b", fontSize: "0.9rem" };
const createBtn = { background: "#1e40af", color: "#fff", padding: "10px 20px", borderRadius: "10px", border: "none", fontWeight: "600", cursor: "pointer", display: "flex", alignItems: "center", gap: "8px", fontSize: "0.85rem" };
const bankBtn = { background: "#fff", color: "#1e40af", padding: "10px 20px", borderRadius: "10px", border: "1px solid #bfdbfe", fontWeight: "600", cursor: "pointer", display: "flex", alignItems: "center", gap: "8px", fontSize: "0.85rem" };
const logoutBtn = { background: "#f1f5f9", color: "#64748b", padding: "10px 12px", borderRadius: "10px", border: "none", cursor: "pointer" };
const errorBanner = { background: "#fef2f2", border: "1px solid #fecaca", color: "#dc2626", padding: "12px 20px", borderRadius: "10px", marginBottom: "20px", fontSize: "0.85rem", position: "relative", zIndex: 1 };
const statsGrid = { display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "24px", marginBottom: "32px" };
const glassStatCard = { background: "#fff", padding: "20px", borderRadius: "16px", border: "1px solid #e2e8f0", display: "flex", alignItems: "center", gap: "16px", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" };
const iconBox = { width: "44px", height: "44px", borderRadius: "10px", display: "flex", justifyContent: "center", alignItems: "center", fontSize: "1.1rem" };
const statNum = { margin: 0, fontSize: "1.5rem", fontWeight: "800" };
const statLabel = { margin: 0, color: "#64748b", fontSize: "0.75rem", fontWeight: "600", textTransform: "uppercase" };
const contentGrid = { display: "flex", gap: "24px", alignItems: "flex-start", position: "relative", zIndex: 1, minWidth: 0 };
const glassSection = { background: "#fff", padding: "24px", borderRadius: "20px", border: "1px solid #e2e8f0", boxShadow: "0 4px 6px -1px rgba(0,0,0,0.02)", minWidth: 0 };
const sectionTitle = { fontSize: "0.75rem", marginBottom: "20px", color: "#1e40af", fontWeight: "800", textTransform: "uppercase", letterSpacing: "1px", display: "flex", alignItems: "center", gap: "8px", margin: "0 0 20px" };
const tableWrapScroll = { overflowX: "auto", borderRadius: "12px" };
const tableStyle = { width: "100%", borderCollapse: "collapse", minWidth: "720px" };
const thStyle = { textAlign: "left", padding: "10px 12px", fontSize: "0.7rem", color: "#94a3b8", borderBottom: "1px solid #f1f5f9", fontWeight: "700", textTransform: "uppercase" };
const tdStyle = { padding: "12px", fontSize: "0.85rem", color: "#475569", borderBottom: "1px solid #f8fafc", verticalAlign: "middle" };
const trStyle = { transition: "0.2s" };
const codeBadge = { background: "#eff6ff", color: "#1e40af", padding: "3px 8px", borderRadius: "6px", fontSize: "0.75rem", fontWeight: "800", fontFamily: "monospace" };
const passcodeBadge = { background: "#f8fafc", color: "#475569", padding: "3px 8px", borderRadius: "6px", fontSize: "0.75rem", fontWeight: "700", border: "1px solid #e2e8f0" };
const copyIconBtn = { background: "none", border: "none", color: "#94a3b8", cursor: "pointer", padding: "2px 4px", marginLeft: "4px" };
const policyTag = (p) => ({ padding: "2px 8px", borderRadius: "20px", fontSize: "0.65rem", fontWeight: "800", textTransform: "uppercase", background: p === "strict" ? "#fef2f2" : p === "moderate" ? "#fffbeb" : "#f0fdf4", color: p === "strict" ? "#ef4444" : p === "moderate" ? "#d97706" : "#16a34a" });
const iconBtn = { background: "#f1f5f9", border: "none", color: "#64748b", cursor: "pointer", padding: "6px 8px", borderRadius: "6px" };
const deleteBtn = { ...iconBtn, color: "#ef4444", background: "#fef2f2", marginLeft: "6px" };
const emptyText = { textAlign: "center", color: "#94a3b8", fontSize: "0.85rem", padding: "20px" };
const examCard = { padding: "14px 16px", borderRadius: "12px", border: "1px solid #e2e8f0", cursor: "pointer", background: "#fafafa", transition: "0.2s" };
const examCardTitle = { fontWeight: "700", color: "#1e293b", fontSize: "0.9rem", marginBottom: "6px" };
const examCardMeta = { display: "flex", justifyContent: "space-between", alignItems: "center" };
const examCodeSmall = { fontSize: "0.7rem", color: "#1e40af", fontWeight: "800", fontFamily: "monospace", background: "#eff6ff", padding: "2px 6px", borderRadius: "4px" };
