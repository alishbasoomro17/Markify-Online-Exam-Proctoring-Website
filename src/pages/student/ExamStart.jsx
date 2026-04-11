import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useExam } from "../../context/ExamContext";
import { motion } from "framer-motion";
import { FiPlay, FiAlertCircle, FiInfo, FiShield, FiCpu, FiEye, FiLock, FiUser } from "react-icons/fi";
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
          animate={{
            x: [0, Math.random() * 50 - 25, 0],
            y: [0, Math.random() * 80 - 40, 0],
            rotate: [0, 10, -10, 0],
            opacity: [0.03, 0.08, 0.03],
          }}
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
  const [exams, setExams] = useState([]);
  const [selectedExam, setSelectedExam] = useState(null);
  const [agreed, setAgreed] = useState(false);
  
  // New State for Credentials
  const [rollNo, setRollNo] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  
  const [botMessage, setBotMessage] = useState("Welcome! I'm Marky, your AI Proctor.");

  const handleSelectExam = useCallback((exam) => {
    if(!exam) return;
    setSelectedExam(exam);
    setBotMessage(`Ready for the ${exam.title || 'Assessment'}?`);

    const policyType = exam.selectedPolicy || exam.policyType || "moderate";
    
    if (policyType === "strict") setPolicy(new StrictPolicy());
    else if (policyType === "moderate") setPolicy(new ModeratePolicy());
    else setPolicy(new LenientPolicy());
  }, [setPolicy]);

  useEffect(() => {
    const list = JSON.parse(localStorage.getItem("all_exams") || "[]");
    setExams(list);
    if (list.length > 0) handleSelectExam(list[0]);
  }, [handleSelectExam]);

  useEffect(() => {
    if (agreed) {
      setBotMessage("Everything looks good! You're cleared for takeoff.");
    }
  }, [agreed]);

  const handleStart = () => {
    if (!selectedExam) return alert("Select an exam.");
    if (!rollNo.trim()) return alert("Please enter your Roll Number.");
    if (!agreed) return alert("Please agree to the terms.");
    
    // Validate Password against the one created in CreateExam
    if (selectedExam.password && passwordInput !== selectedExam.password) {
      setBotMessage("Invalid access password. Please try again.");
      return alert("Incorrect Exam Password.");
    }

    // Save student info for the dashboard/results
    localStorage.setItem("current_student_roll", rollNo);
    localStorage.setItem("current_exam_id", selectedExam.id);
    
    document.documentElement.requestFullscreen().catch(() => {});
    startExam();
    nav("/exam");
  };

  return (
    <div style={styles.pageWrapper}>
      <FloatingBackground />
      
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
        <div style={styles.instructionSide}>
           <div style={styles.logo}>Markify<span style={{color: '#10b981'}}>.</span></div>
          <h4 style={styles.sectionTitle}>System Instructions</h4>
          <p style={styles.subtitle}>Please read the following guidelines carefully.</p>
          
          <div style={styles.policyList}>
            <div style={styles.policyCard}>
              <div style={styles.iconCircle}><FiShield size={18} color="#1e40af" /></div>
              <div>
                <strong style={styles.policyName}>Full-Screen Mode</strong>
                <p style={styles.policyDesc}>The exam will launch in full-screen. Exiting will trigger a flag.</p>
              </div>
            </div>
            <div style={styles.policyCard}>
              <div style={styles.iconCircle}><FiEye size={18} color="#1e40af" /></div>
              <div>
                <strong style={styles.policyName}>AI Proctoring</strong>
                <p style={styles.policyDesc}>Tab switching and browser resizing are monitored in real-time.</p>
              </div>
            </div>
            <div style={styles.policyCard}>
              <div style={styles.iconCircle}><FiCpu size={18} color="#1e40af" /></div>
              <div>
                <strong style={styles.policyName}>Auto-Submission</strong>
                <p style={styles.policyDesc}>Progress is saved and submitted automatically on timeout.</p>
              </div>
            </div>
          </div>
        </div>

        <div style={styles.selectionSide}>
          <h4 style={styles.sectionTitle}>Assessment Hub</h4>
          <p style={styles.subtitle}>Enter your details to proceed.</p>

          {/* ROLL NUMBER INPUT */}
          <div style={styles.selectionBox}>
            <label style={styles.labelStyle}><FiUser size={12} /> Student Roll Number</label>
            <input 
              type="text" 
              placeholder="e.g. SE-042" 
              style={styles.selectInput}
              value={rollNo}
              onChange={(e) => setRollNo(e.target.value)}
            />
          </div>

          <div style={styles.selectionBox}>
            <label style={styles.labelStyle}>Available Assessments</label>
            <select 
              style={styles.selectInput} 
              value={selectedExam?.id || ""}
              onChange={(e) => handleSelectExam(exams.find(ex => ex.id === e.target.value))}
            >
              {exams.length > 0 ? (
                exams.map(ex => <option key={ex.id} value={ex.id}>{ex.title}</option>)
              ) : (
                <option>No assessments available</option>
              )}
            </select>
          </div>

          {selectedExam && (
            <>
              <div style={styles.detailsBox}>
                <div style={styles.detailRow}>
                  <FiInfo color="#1e40af" /> 
                  <span style={styles.detailText}>Duration: <strong>{selectedExam.timer || selectedExam.duration || 0} Minutes</strong></span>
                </div>
                <div style={styles.detailRow}>
                  <FiAlertCircle color={(selectedExam.selectedPolicy || selectedExam.policyType) === 'strict' ? "#ef4444" : "#f59e0b"} /> 
                  <span style={styles.detailText}>Integrity Level: 
                    <strong style={{color: (selectedExam.selectedPolicy || selectedExam.policyType) === 'strict' ? '#ef4444' : '#1e40af', marginLeft: '5px'}}>
                      {(selectedExam.selectedPolicy || selectedExam.policyType || "MODERATE").toUpperCase()}
                    </strong>
                  </span>
                </div>
              </div>

              {/* PASSWORD FIELD - Validates against CreateExam 'password' */}
              {selectedExam.password && (
                <div style={styles.selectionBox}>
                  <label style={styles.labelStyle}><FiLock size={12} /> Access Password Required</label>
                  <input 
                    type="password" 
                    placeholder="Enter exam password" 
                    style={styles.selectInput}
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                  />
                </div>
              )}
            </>
          )}

          <div style={styles.agreementSection}>
            <label style={styles.checkboxLabel}>
              <input type="checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)} style={styles.checkbox} />
              <span>I agree to the proctoring guidelines and security protocols.</span>
            </label>
          </div>

          <motion.button 
            whileHover={agreed ? { scale: 1.02, backgroundColor: '#1e3a8a' } : {}}
            whileTap={agreed ? { scale: 0.98 } : {}}
            disabled={!agreed || exams.length === 0} 
            onClick={handleStart} 
            style={agreed ? styles.startBtnActive : styles.startBtnDisabled}
          >
            <FiPlay /> START ASSESSMENT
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
  botContainer: { position: 'fixed', bottom: '40px', right: '60px', zIndex: 100, display: 'flex', flexDirection: 'column', alignItems: 'center' },
  speechBubble: { background: '#1e40af', color: '#fff', padding: '12px 20px', borderRadius: '18px', fontSize: '0.8rem', fontWeight: '700', marginBottom: '15px', maxWidth: '200px', textAlign: 'center', position: 'relative', boxShadow: '0 10px 25px rgba(30, 64, 175, 0.2)' },
  bubbleArrow: { position: 'absolute', bottom: '-8px', left: '50%', transform: 'translateX(-50%)', width: '0', height: '0', borderLeft: '10px solid transparent', borderRight: '10px solid transparent', borderTop: '10px solid #1e40af' },
  botBody: { width: '55px', height: '45px', background: '#1e40af', borderRadius: '14px 14px 22px 22px', position: 'relative', borderBottom: '4px solid #1e3a8a' },
  botHead: { width: '40px', height: '22px', background: '#fff', borderRadius: '6px', margin: '10px auto', display: 'flex', justifyContent: 'space-evenly', alignItems: 'center' },
  botEye: { width: '7px', height: '7px', background: '#1e40af', borderRadius: '50%' },
  botAntenna: { width: '4px', height: '10px', background: '#1e40af', position: 'absolute', top: '-10px', left: '50%', transform: 'translateX(-50%)', borderRadius: '2px' },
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
  selectionBox: { marginBottom: "20px" },
  labelStyle: { display: "block", marginBottom: "8px", fontWeight: "800", fontSize: "0.7rem", color: "#94a3b8", textTransform: 'uppercase' },
  selectInput: { width: "100%", padding: "14px", borderRadius: "12px", background: "#fff", border: "1px solid #e2e8f0", color: "#0f172a", outline: "none", fontSize: "0.95rem", fontWeight: "600" },
  detailsBox: { background: "#f8fafc", padding: "20px", borderRadius: "16px", marginBottom: "20px", display: "flex", flexDirection: "column", gap: "12px", border: "1px solid #e2e8f0" },
  detailRow: { display: "flex", alignItems: "center", gap: "12px", fontSize: "0.9rem", color: "#475569" },
  agreementSection: { marginBottom: "25px" },
  checkboxLabel: { display: "flex", gap: "10px", fontSize: "0.8rem", color: "#64748b", cursor: "pointer", fontWeight: "500" },
  checkbox: { accentColor: "#1e40af" },
  startBtnActive: { width: "100%", padding: "18px", borderRadius: "14px", border: "none", fontWeight: "800", fontSize: "0.95rem", cursor: "pointer", background: "#1e40af", color: "#fff", display: "flex", justifyContent: "center", alignItems: "center", gap: "10px", boxShadow: "0 10px 25px rgba(30, 64, 175, 0.2)" },
  startBtnDisabled: { width: "100%", padding: "18px", borderRadius: "14px", border: "none", fontWeight: "800", fontSize: "0.95rem", background: "#f1f5f9", color: "#94a3b8", cursor: "not-allowed", display: "flex", justifyContent: "center", alignItems: "center", gap: "10px" },
};