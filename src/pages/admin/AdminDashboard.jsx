import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { 
  FiPlus, FiActivity, FiUsers, FiBookOpen, FiTrash2, 
  FiExternalLink, FiAlertTriangle, FiClock, FiUser, FiAward 
} from "react-icons/fi";

export default function AdminDashboard() {
  const [exams, setExams] = useState([]);
  const [logs, setLogs] = useState([]);
  const nav = useNavigate();

  const loadData = () => {
    const savedExams = JSON.parse(localStorage.getItem("all_exams") || "[]");
    const savedLogs = JSON.parse(localStorage.getItem("exam_logs") || "[]");
    setLogs(savedLogs.sort((a, b) => b.timestamp - a.timestamp));
    setExams(savedExams);
  };

  useEffect(() => {
    loadData();
    window.addEventListener("storage", loadData);
    return () => window.removeEventListener("storage", loadData);
  }, []);

  const deleteExam = (id) => {
    if (!window.confirm("Delete this exam and all associated results?")) return;
    const updated = exams.filter(e => e.id !== id);
    localStorage.setItem("all_exams", JSON.stringify(updated));
    setExams(updated);
  };

  // --- Performance & Leaderboard Logic ---
  const leaderboard = exams
    .flatMap(exam => 
      (exam.attempts || []).map(attempt => ({
        ...attempt,
        examTitle: exam.title
      }))
    )
    .sort((a, b) => b.score - a.score);

  // --- Helper for Ranking Colors ---
  const getRankStyle = (index) => {
    if (index === 0) return { background: '#fffbeb', borderLeft: '4px solid #fbbf24' }; // Gold
    if (index === 1) return { borderLeft: '4px solid #94a3b8' }; // Silver
    if (index === 2) return { borderLeft: '4px solid #cd7f32' }; // Bronze
    return { borderLeft: '1px solid #e2e8f0' };
  };

  const getBadgeColor = (index) => {
    if (index === 0) return '#fbbf24';
    if (index === 1) return '#94a3b8';
    if (index === 2) return '#cd7f32';
    return '#e2e8f0';
  };

  return (
    <div style={dashWrapper}>
      <div style={bgBlur1}></div>
      <div style={bgBlur2}></div>

      <header style={headerStyle}>
        <div>
          <h1 style={mainTitle}>Markify Command Center</h1>
          <p style={subTitle}>AI Proctoring: <span style={{color: '#10b981', fontWeight: '600'}}>● Active Monitoring</span></p>
        </div>
        <button onClick={() => nav("/admin/create")} style={createBtn}>
          <FiPlus /> New Assessment
        </button>
      </header>

      {/* Stats Overview */}
      <div style={statsGrid}>
        <div style={glassStatCard}>
          <div style={{...iconBox, background: '#eff6ff'}}><FiBookOpen color="#3b82f6" /></div>
          <div><h3 style={statNum}>{exams.length}</h3><p style={statLabel}>Exams</p></div>
        </div>
        <div style={glassStatCard}>
          <div style={{...iconBox, background: '#ecfdf5'}}><FiUsers color="#10b981" /></div>
          <div><h3 style={statNum}>{leaderboard.length}</h3><p style={statLabel}>Total Attempts</p></div>
        </div>
        <div style={glassStatCard}>
          <div style={{...iconBox, background: '#fef2f2'}}><FiActivity color="#ef4444" /></div>
          <div><h3 style={statNum}>{logs.length}</h3><p style={statLabel}>Incidents</p></div>
        </div>
      </div>

      <div style={contentGrid}>
        {/* COLUMN 1: EXAM LIST */}
        <div style={{...glassSection, flex: 1.5}}>
          <h2 style={sectionTitle}>Assessment Monitor</h2>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={thStyle}>Exam</th>
                <th style={thStyle}>Students</th>
                <th style={thStyle}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {exams.map(exam => (
                <tr key={exam.id} style={trStyle}>
                  <td style={tdStyle}><strong>{exam.title}</strong></td>
                  <td style={tdStyle}>{exam.attempts?.length || 0}</td>
                  <td style={tdStyle}>
                    <button style={iconBtn} onClick={() => nav(`/admin/results/${exam.id}`)}><FiExternalLink /></button>
                    <button style={deleteBtn} onClick={() => deleteExam(exam.id)}><FiTrash2 /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {exams.length === 0 && <p style={emptyText}>No assessments found.</p>}
        </div>

        {/* COLUMN 2: LEADERBOARD (High/Low Performance) */}
        <div style={{...glassSection, flex: 1.2}}>
          <h2 style={sectionTitle}><FiAward /> Top Performers</h2>
          <div style={logScrollContainer}>
            {leaderboard.length > 0 ? leaderboard.map((st, idx) => (
              <div key={idx} style={{...logItem, ...getRankStyle(idx)}}>
                <div style={logHeader}>
                  <span style={logUser}>
                    <span style={{...rankBadge, background: getBadgeColor(idx), color: idx <= 2 ? '#fff' : '#64748b'}}>
                      {idx + 1}
                    </span>
                    {st.username} 
                    <small style={{color: '#94a3b8', fontWeight: '400', marginLeft: '5px'}}>
                      #{st.rollNo || "000"}
                    </small>
                  </span>
                  <span style={{fontWeight: '800', color: st.score >= 50 ? '#10b981' : '#ef4444'}}>
                    {st.score}%
                  </span>
                </div>
                <div style={logExamName}>{st.examTitle}</div>
              </div>
            )) : <p style={emptyText}>No data available.</p>}
          </div>
        </div>

        {/* COLUMN 3: MINI INCIDENT FEED */}
        <div style={{...glassSection, flex: 1}}>
          <h2 style={sectionTitle}>Live Security</h2>
          <div style={logScrollContainer}>
            {logs.length > 0 ? logs.slice(0, 10).map((log, index) => (
              <div key={index} style={{...logItem, padding: '12px', border: '1px solid #fee2e2'}}>
                <div style={{fontSize: '0.8rem', fontWeight: '700', color: '#1e293b'}}>{log.username}</div>
                <div style={{fontSize: '0.75rem', color: '#ef4444', marginTop: '4px', display: 'flex', gap: '5px'}}>
                   <FiAlertTriangle /> {log.type.split('_').join(' ')}
                </div>
              </div>
            )) : <p style={emptyText}>No incidents.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

// --- Styles ---
const dashWrapper = { padding: "40px", minHeight: "100vh", background: "#f8fafc", fontFamily: "'Inter', sans-serif", position: "relative", overflow: "hidden" };
const bgBlur1 = { position: "absolute", width: "400px", height: "400px", background: "radial-gradient(circle, rgba(59, 130, 246, 0.05) 0%, transparent 70%)", top: "-100px", right: "-100px" };
const bgBlur2 = { position: "absolute", width: "600px", height: "600px", background: "radial-gradient(circle, rgba(99, 102, 241, 0.03) 0%, transparent 70%)", bottom: "-200px", left: "-100px" };
const headerStyle = { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "40px", position: 'relative', zIndex: 1 };
const mainTitle = { margin: 0, fontSize: "1.7rem", fontWeight: "800", color: "#0f172a" };
const subTitle = { margin: 0, color: "#64748b", fontSize: "0.9rem" };
const createBtn = { background: "#1e40af", color: "#fff", padding: "12px 24px", borderRadius: "12px", border: "none", fontWeight: "600", cursor: "pointer", display: 'flex', alignItems: 'center', gap: '8px' };
const statsGrid = { display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "24px", marginBottom: "32px" };
const glassStatCard = { background: "#fff", padding: "20px", borderRadius: "16px", border: "1px solid #e2e8f0", display: "flex", alignItems: "center", gap: "16px", boxShadow: '0 1px 3px rgba(0,0,0,0.05)' };
const iconBox = { width: "44px", height: "44px", borderRadius: "10px", display: "flex", justifyContent: "center", alignItems: "center", fontSize: "1.1rem" };
const statNum = { margin: 0, fontSize: "1.5rem", fontWeight: "800" };
const statLabel = { margin: 0, color: "#64748b", fontSize: "0.75rem", fontWeight: "600", textTransform: 'uppercase' };
const contentGrid = { display: "flex", gap: "24px", alignItems: "flex-start" };
const glassSection = { background: "#fff", padding: "24px", borderRadius: "20px", border: "1px solid #e2e8f0", boxShadow: '0 4px 6px -1px rgba(0,0,0,0.02)' };
const sectionTitle = { fontSize: "0.85rem", marginBottom: "20px", color: "#1e40af", fontWeight: "700", textTransform: "uppercase", letterSpacing: "1px", display: 'flex', alignItems: 'center', gap: '8px' };
const tableStyle = { width: "100%", borderCollapse: "collapse" };
const thStyle = { textAlign: "left", padding: "12px", fontSize: "0.75rem", color: "#94a3b8", borderBottom: '1px solid #f1f5f9' };
const tdStyle = { padding: "14px 12px", fontSize: "0.9rem", color: "#475569", borderBottom: '1px solid #f8fafc' };
const trStyle = { transition: "0.2s" };
const logScrollContainer = { maxHeight: "550px", overflowY: "auto" };
const logItem = { background: "#fff", padding: "14px", borderRadius: "12px", border: "1px solid #f1f5f9", marginBottom: "10px" };
const logHeader = { display: "flex", justifyContent: "space-between", alignItems: 'center' };
const logUser = { fontSize: "0.85rem", fontWeight: "700", color: "#1e293b", display: 'flex', alignItems: 'center' };
const logExamName = { fontSize: "0.7rem", color: "#3b82f6", marginTop: "6px", fontWeight: "600" };
const rankBadge = { width: '22px', height: '22px', borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.65rem', marginRight: '10px', fontWeight: '800' };
const iconBtn = { background: "#f1f5f9", border: "none", color: "#64748b", cursor: "pointer", padding: "6px", borderRadius: "6px" };
const deleteBtn = { ...iconBtn, color: "#ef4444", marginLeft: "6px" };
const emptyText = { textAlign: "center", color: "#94a3b8", fontSize: "0.8rem", padding: "20px" };