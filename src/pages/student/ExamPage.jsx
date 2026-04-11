import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import useProctoring from "../../hooks/useProctoring";
import { useExam } from "../../context/ExamContext";
import { FiClock, FiShield, FiCheckCircle, FiAlertTriangle } from "react-icons/fi";

export default function ExamPage() {
  const { state, policy, submitExam } = useExam();
  const nav = useNavigate();
  const [lastWarning, setLastWarning] = useState(null);
  const [answers, setAnswers] = useState({});

  const currentUser = useMemo(() => {
    return JSON.parse(localStorage.getItem("current_user") || '{"name": "Guest Student"}');
  }, []);

  const activeExam = useMemo(() => {
    const allExams = JSON.parse(localStorage.getItem("all_exams") || "[]");
    const currentExamId = localStorage.getItem("current_exam_id"); 
    return allExams.find(ex => ex.id === currentExamId);
  }, []);

  const [timeLeft, setTimeLeft] = useState(() => activeExam ? activeExam.duration * 60 : 600);

  useProctoring();

  const logSecurityIncident = useCallback((type, details) => {
    const userRaw = localStorage.getItem("current_user");
    const user = userRaw ? JSON.parse(userRaw) : { name: "Unknown Student" };
    const currentId = localStorage.getItem("current_exam_id");
    const allExams = JSON.parse(localStorage.getItem("all_exams") || "[]");
    const exam = allExams.find(ex => ex.id === currentId);
    const savedLogs = JSON.parse(localStorage.getItem("exam_logs") || "[]");
    
    const newLog = {
      id: Date.now(),
      username: user.name, 
      examTitle: exam ? exam.title : "General Assessment", 
      type: type,
      details: details,
      timestamp: Date.now()
    };
    
    localStorage.setItem("exam_logs", JSON.stringify([newLog, ...savedLogs]));
    window.dispatchEvent(new Event("storage")); 
  }, []);

  const handleFinalSubmit = useCallback(() => {
    if (!activeExam) return;

    let correctCount = 0;
    const performanceAudit = activeExam.questions.map(q => {
      const isCorrect = q.type !== "paragraph" && answers[q.id] === q.correct;
      if (isCorrect) correctCount++;
      return {
        question: q.text,
        userAnswer: q.type === "paragraph" ? answers[q.id] : q.options?.[answers[q.id]],
        correctAnswer: q.type === "paragraph" ? "TBD" : q.options?.[q.correct],
        isCorrect: q.type === "paragraph" ? true : isCorrect
      };
    });
    
    const finalScore = Math.round((correctCount / activeExam.questions.length) * 100);

    const resultData = {
      examTitle: activeExam.title,
      score: finalScore,
      audit: performanceAudit,
      studentName: currentUser.name,
      date: new Date().toLocaleDateString(),
      violations: policy.violations,
      violationLimit: policy.limit
    };
    localStorage.setItem("last_attempt_results", JSON.stringify(resultData));

    const allExams = JSON.parse(localStorage.getItem("all_exams") || "[]");
    const updated = allExams.map(ex => ex.id === activeExam.id ? {
      ...ex, 
      attempts: [...(ex.attempts || []), { 
        student: currentUser.name, 
        score: finalScore, 
        date: new Date().toLocaleString(),
        violations: policy.violations,
        flags: policy.violations > 0 ? 1 : 0
      }]
    } : ex);
    
    localStorage.setItem("all_exams", JSON.stringify(updated));
    submitExam();
    nav("/completed");
  }, [submitExam, nav, activeExam, answers, policy, currentUser]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) logSecurityIncident("TAB_SWITCH", "User switched tabs or minimized browser.");
    };
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) logSecurityIncident("FULLSCREEN_EXIT", "User exited full-screen mode.");
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, [logSecurityIncident]);

  useEffect(() => {
    if (timeLeft <= 0) { handleFinalSubmit(); return; }
    const timer = setInterval(() => setTimeLeft(p => p - 1), 1000);
    return () => clearInterval(timer);
  }, [timeLeft, handleFinalSubmit]);

  useEffect(() => {
    const warn = (e) => { 
      setLastWarning(e.detail); 
      setTimeout(() => setLastWarning(null), 4000); 
    };
    window.addEventListener("proctor-warning", warn);
    return () => window.removeEventListener("proctor-warning", warn);
  }, []);

  if (!activeExam || (state.getName() !== "InProgressState" && state.getName() !== "AutoSubmittedState")) {
    return <Navigate to="/completed" />;
  }

  return (
    <div style={pageContainer}>
      {lastWarning && (
        <div style={toastStyle}>
          <FiAlertTriangle size={24} color="#ef4444" />
          <div>
            <div style={{fontWeight: '800', color: '#ef4444', fontSize: '0.9rem'}}>SECURITY PROTOCOL BREACH</div>
            <p style={{margin: '4px 0 0 0', fontSize:'0.85rem', color: '#1e293b'}}>{lastWarning.message}</p>
          </div>
        </div>
      )}
      
      <nav style={navStyle}>
        <div style={navLeft}>
          <div style={examBadge}>Live Session</div>
          <h2 style={examTitle}>{activeExam.title}</h2>
          <div style={statusLabel}>
            <span style={pulseDot}></span>
            <FiShield size={14} /> AI Proctoring: {policy.name} • {currentUser.name}
          </div>
        </div>
        
        <div style={navRight}>
          <div style={timerContainer(timeLeft < 60)}>
            <FiClock size={20} />
            <span>{Math.floor(timeLeft/60)}:{String(timeLeft%60).padStart(2,'0')}</span>
          </div>
          <button onClick={handleFinalSubmit} style={finishBtn}>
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
              {(q.type === "mcq" || q.type === "tf") ? q.options.map((opt, i) => (
                <label key={i} style={optStyle(answers[q.id] === i)}>
                  <div style={radioCircle(answers[q.id] === i)}>
                    {answers[q.id] === i && <div style={innerDot} />}
                  </div>
                  <input 
                    type="radio" 
                    name={q.id} 
                    style={{display: 'none'}}
                    checked={answers[q.id] === i} 
                    onChange={() => setAnswers({...answers, [q.id]: i})} 
                  /> 
                  <span style={optText(answers[q.id] === i)}>{opt}</span>
                </label>
              )) : (
                <textarea 
                  style={txtStyle} 
                  placeholder="Type your comprehensive answer here..." 
                  onChange={e => setAnswers({...answers, [q.id]: e.target.value})} 
                />
              )}
            </div>
          </div>
        ))}
      </main>
    </div>
  );
}

// --- THEME STYLES ---

const pageContainer = { 
  background: "#f8fafc", 
  minHeight: "100vh", 
  fontFamily: "'Inter', sans-serif",
  paddingBottom: '100px'
};

const navStyle = { 
  display:'flex', 
  justifyContent:'space-between', 
  alignItems: 'center',
  padding:'0 60px', 
  height: '90px',
  background:'rgba(255,255,255,0.9)', 
  backdropFilter: 'blur(10px)',
  borderBottom: '1px solid #e2e8f0',
  color:'#1e293b', 
  position:'sticky', 
  top:0, 
  zIndex: 1000 
};

const navLeft = { display: 'flex', flexDirection: 'column', gap: '2px' };
const examBadge = { background: '#eff6ff', color: '#1e40af', padding: '2px 8px', borderRadius: '6px', fontSize: '0.65rem', fontWeight: '800', textTransform: 'uppercase', width: 'fit-content' };
const examTitle = { margin: 0, fontSize: '1.25rem', fontWeight: '800', color: '#1e40af' };

const navRight = { display:'flex', alignItems:'center', gap:'24px' };

const timerContainer = (urgent) => ({
  display: 'flex',
  alignItems: 'center',
  gap: '10px',
  background: urgent ? '#fef2f2' : '#f8fafc',
  padding: '10px 18px',
  borderRadius: '12px',
  color: urgent ? '#ef4444' : '#1e40af',
  fontWeight: '800',
  fontSize: '1.2rem',
  border: urgent ? '1px solid #fee2e2' : '1px solid #e2e8f0'
});

const finishBtn = { 
  background:'#1e40af', 
  color:'#fff', 
  border:'none', 
  padding:'12px 24px', 
  borderRadius:'12px', 
  fontWeight: '800', 
  cursor:'pointer',
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  boxShadow: '0 10px 15px -3px rgba(30, 64, 175, 0.3)',
  transition: '0.2s'
};

const statusLabel = { color: '#64748b', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: '600' };
const pulseDot = { width: '8px', height: '8px', background: '#10b981', borderRadius: '50%', animation: 'pulse 1.5s infinite' };

const mainContent = { maxWidth:'800px', margin:'50px auto', padding:'0 20px' };

const qCard = { 
  background:'#fff', 
  padding:'40px', 
  borderRadius:'24px', 
  border:'1px solid #e2e8f0', 
  marginBottom:'40px', 
  boxShadow: '0 4px 6px -1px rgba(0,0,0,0.02), 0 10px 15px -3px rgba(0,0,0,0.03)' 
};

const qHeader = { display: 'flex', justifyContent: 'space-between', marginBottom: '15px' };
const qNumber = { fontSize: '0.75rem', fontWeight: '800', color: '#94a3b8', letterSpacing: '1px' };
const savedTag = { fontSize: '0.7rem', color: '#10b981', fontWeight: '700' };

const questionText = { fontSize: '1.2rem', color: '#1e293b', fontWeight: '700', lineHeight: '1.6' };
const optionsContainer = { display: 'flex', flexDirection: 'column', gap: '14px', marginTop: '30px' };

const optStyle = (act) => ({ 
  display: 'flex', 
  alignItems: 'center', 
  padding:'18px 24px', 
  border: act ? '2px solid #1e40af' : '1px solid #e2e8f0', 
  borderRadius:'16px', 
  background: act ? '#eff6ff' : '#fff', 
  cursor:'pointer', 
  transition: '0.2s cubic-bezier(0.4, 0, 0.2, 1)',
  gap: '15px'
});

const radioCircle = (selected) => ({
  width: '20px', height: '20px', borderRadius: '50%', border: `2px solid ${selected ? '#1e40af' : '#cbd5e1'}`,
  display: 'flex', justifyContent: 'center', alignItems: 'center', background: '#fff'
});
const innerDot = { width: '10px', height: '10px', borderRadius: '50%', background: '#1e40af' };
const optText = (act) => ({ fontSize: '1rem', fontWeight: act ? '700' : '500', color: act ? '#1e40af' : '#475569' });

const txtStyle = { 
  width:'100%', minHeight:'200px', padding:'25px', borderRadius:'18px', 
  border:'1px solid #e2e8f0', fontSize: '1.05rem', outline: 'none', 
  background: '#fcfcfc', color: '#1e293b', lineHeight: '1.6' 
};

const toastStyle = { 
  position:'fixed', top:'110px', right:'30px', background:'#fff', 
  borderLeft: '6px solid #ef4444', padding:'20px 25px', borderRadius:'16px', 
  zIndex:2000, boxShadow: '0 25px 50px -12px rgba(0,0,0,0.15)', 
  width: '350px', display: 'flex', gap: '15px', alignItems: 'center'
};