import React, { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { 
  FiShield, FiTrash2, FiSettings, FiList, FiSave, FiLock, FiClock,
  FiChevronLeft, FiAlignLeft, FiCheckCircle, FiUpload, FiShuffle, 
  FiTag, FiLink, FiCopy, FiExternalLink, FiImage, FiZap, FiEdit3, FiCamera 
} from "react-icons/fi";

export default function CreateExam() {
  const nav = useNavigate();
  const fileInputRef = useRef(null);
  const logoInputRef = useRef(null);
  
  // --- Core State ---
  const [examName, setExamName] = useState("");
  const [logo, setLogo] = useState(null); // Stores base64 logo
  const [questions, setQuestions] = useState([
    { id: Date.now(), type: "mcq", text: "", category: "General", options: ["", "", "", ""], correct: 0 }
  ]);

  // --- Advanced Settings & Policies ---
  const [settings, setSettings] = useState({
    selectedPolicy: "moderate", 
    passMark: 50,
    timer: 60,
    password: "",
    isRandomized: false,
    restrictCopyPaste: true,
    brandColor: "#0f172a", // Kept for logic, but UI switched to Logo
  });

  // --- UI Flow State ---
  const [isPublished, setIsPublished] = useState(false);
  const [publishedId, setPublishedId] = useState("");

  const updateSetting = (field, value) => setSettings({...settings, [field]: value});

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
      options: type === "mcq" ? ["", "", "", ""] : (type === "tf" ? ["True", "False"] : []), 
      correct: type === "paragraph" ? "" : 0 
    };
    setQuestions([...questions, newQ]);
  };

  const handlePublish = () => {
    if (!examName) return alert("Please name your assessment.");
    const newId = `EXAM-${Date.now()}`;
    const newExam = {
      id: newId,
      title: examName,
      logo: logo, // Saved for certificates
      ...settings,
      questions,
      createdAt: new Date().toISOString(),
      attempts: []
    };

    const existingExams = JSON.parse(localStorage.getItem("all_exams") || "[]");
    localStorage.setItem("all_exams", JSON.stringify([...existingExams, newExam]));
    
    setPublishedId(newId);
    setIsPublished(true);
  };

 if (isPublished) {
    // Determine what to show if password is empty
    const displayPasscode = settings.password || "No Password Set";

    return (
      <div style={deliveryOverlay}>
        <div style={deliveryCard}>
          <div style={successIcon}><FiCheckCircle size={40} color="#22c55e" /></div>
          <h2 style={{margin: '0 0 8px 0'}}>Assessment Live!</h2>
          <p style={{color: '#64748b', marginBottom: '32px'}}>
            Your branded exam "{examName}" is ready. <br/> 
            Share the <b>Access Passcode</b> below with students.
          </p>
          
          <div style={linkBox}>
            <FiLock color="#94a3b8" />
            <span style={linkText}>{displayPasscode}</span>
            <button 
              onClick={() => {
                if(!settings.password) return alert("No password to copy!");
                navigator.clipboard.writeText(settings.password); 
                alert("Passcode Copied!");
              }} 
              style={copyActionBtn}
            >
              <FiCopy /> Copy
            </button>
          </div>

          <div style={btnGroupVertical}>
            <button onClick={() => window.open(`/take/${publishedId}`, '_blank')} style={previewBtn}>
              <FiExternalLink /> Open Student View
            </button>
            <button onClick={() => nav("/admin")} style={backToDashBtn}>Go to Dashboard</button>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div style={containerStyle}>
      <header style={headerStyle}>
        <div style={headerLeft}>
          <button onClick={() => nav("/admin")} style={iconBtn}><FiChevronLeft /> Dashboard</button>
          <div style={divider} />
          <h2 style={brandTitle}>Assessment Builder</h2>
        </div>
        <div style={{display: 'flex', gap: '12px'}}>
            <button onClick={() => fileInputRef.current.click()} style={importBtn}><FiUpload /> Import CSV</button>
            <button onClick={handlePublish} style={publishBtn}><FiSave /> Save & Publish</button>
            <input type="file" ref={fileInputRef} style={{display: 'none'}} />
        </div>
      </header>

      <div style={workspaceStyle}>
        <aside style={configPanel}>
            
           {/* SECTION: BRANDING & IDENTITY */}
           <div style={panelSection}>
              <h4 style={panelHeader}><FiImage /> Branding & Identity</h4>
              <div style={logoUploadContainer} onClick={() => logoInputRef.current.click()}>
                {logo ? (
                    <img src={logo} alt="Logo" style={logoPreview} />
                ) : (
                    <div style={logoPlaceholder}>
                        <FiCamera size={20} />
                        <span>Upload Logo</span>
                    </div>
                )}
                <input type="file" ref={logoInputRef} onChange={handleLogoUpload} style={{display:'none'}} accept="image/*" />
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

           {/* SECTION: POLICIES */}
           <div style={panelSection}>
              <h4 style={panelHeader}><FiShield /> Proctored Security</h4>
              <div style={policyToggle}>
                {['strict', 'moderate', 'lenient'].map(p => (
                  <button 
                    key={p} 
                    onClick={() => updateSetting('selectedPolicy', p)} 
                    style={policyBtn(settings.selectedPolicy === p, p)}
                  >
                    {p.toUpperCase()}
                  </button>
                ))}
              </div>
           </div>

           {/* SECTION: SCORING & TIME */}
           <div style={panelSection}>
              <h4 style={panelHeader}><FiZap /> Scoring & Time</h4>
              <div style={flexRow}>
                <div style={inputGroup}>
                  <label style={inputLabel}><FiClock /> Minutes</label>
                  <input type="number" style={textInput} value={settings.timer} onChange={(e) => updateSetting('timer', e.target.value)} />
                </div>
                <div style={inputGroup}>
                  <label style={inputLabel}><FiCheckCircle /> Pass %</label>
                  <input type="number" style={textInput} value={settings.passMark} onChange={(e) => updateSetting('passMark', e.target.value)} />
                </div>
              </div>
           </div>

           {/* SECTION: ACCESS CONTROL */}
           <div style={panelSection}>
              <h4 style={panelHeader}><FiLock /> Access Control</h4>
              <div style={inputGroup}>
                <label style={inputLabel}>Access Password</label>
                <input type="password" style={textInput} placeholder="No password" value={settings.password} onChange={(e) => updateSetting('password', e.target.value)} />
              </div>
              <div style={toggleRow} onClick={() => updateSetting('isRandomized', !settings.isRandomized)}>
                <span style={inputLabel}>Randomize Questions</span>
                <div style={switchStyle(settings.isRandomized)}><div style={switchKnob(settings.isRandomized)} /></div>
              </div>
              <div style={toggleRow} onClick={() => updateSetting('restrictCopyPaste', !settings.restrictCopyPaste)}>
                <span style={inputLabel}>Disable Copy/Paste</span>
                <div style={switchStyle(settings.restrictCopyPaste)}><div style={switchKnob(settings.restrictCopyPaste)} /></div>
              </div>
           </div>
        </aside>

        <main style={canvasStyle}>
           <div style={canvasHeader}>
              <h3 style={{margin:0}}>Question Bank <span style={qCountBadge}>{questions.length}</span></h3>
              <div style={addActions}>
                  <button onClick={() => addQuestion("mcq")} style={typeBtn}><FiList /> Add MCQ</button>
                  <button onClick={() => addQuestion("tf")} style={typeBtn}><FiCheckCircle /> Add T/F</button>
              </div>
           </div>

           {questions.map((q, idx) => (
              <div key={q.id} style={qCard}>
                 <div style={qCardHeader}>
                    <div style={{display:'flex', gap: '12px', alignItems:'center'}}>
                        <span style={qNumber}>{idx + 1 < 10 ? `0${idx + 1}` : idx + 1}</span>
                        <div style={categoryWrapper}>
                            <FiTag size={12} color="#94a3b8" />
                            <input style={categoryInput} value={q.category} onChange={(e) => {
                                const up = [...questions]; up[idx].category = e.target.value; setQuestions(up);
                            }} placeholder="Category..." />
                        </div>
                    </div>
                    <button onClick={() => setQuestions(questions.filter(x => x.id !== q.id))} style={deleteBtn}><FiTrash2 size={18}/></button>
                 </div>
                 <textarea style={qTextArea} placeholder="Type your question here..." value={q.text} onChange={(e) => {
                    const up = [...questions]; up[idx].text = e.target.value; setQuestions(up);
                 }} />
                 
                 {q.type === "mcq" && (
                    <div style={optionsGrid}>
                      {q.options.map((opt, oIdx) => (
                        <div key={oIdx} style={optionInputRow}>
                          <input type="radio" checked={q.correct === oIdx} onChange={() => {
                             const up = [...questions]; up[idx].correct = oIdx; setQuestions(up);
                          }} />
                          <input style={optionText} value={opt} onChange={(e) => {
                            const up = [...questions]; up[idx].options[oIdx] = e.target.value; setQuestions(up);
                          }} placeholder={`Option ${oIdx + 1}`} />
                        </div>
                      ))}
                    </div>
                 )}

                 {q.type === "tf" && (
                    <div style={optionsGrid}>
                        {["True", "False"].map((opt, oIdx) => (
                             <div key={oIdx} style={{...optionInputRow, background: q.correct === oIdx ? '#f0fdf4' : '#f8fafc'}}>
                             <input type="radio" checked={q.correct === oIdx} onChange={() => {
                                const up = [...questions]; up[idx].correct = oIdx; setQuestions(up);
                             }} />
                             <span style={{fontSize:'0.9rem', color:'#475569'}}>{opt}</span>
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

// --- Combined Styles ---
const containerStyle = { background: "#f8fafc", minHeight: "100vh", fontFamily: 'Inter, sans-serif', paddingBottom: '100px' };
const headerStyle = { display: "flex", justifyContent: "space-between", alignItems: "center", background: "#fff", padding: "0 40px", height: "80px", borderBottom: "1px solid #e2e8f0", position: 'sticky', top: 0, zIndex: 10 };
const headerLeft = { display: "flex", alignItems: "center", gap: "24px" };
const brandTitle = { fontSize: "1.1rem", margin: 0, fontWeight: "700", color: "#0f172a" };
const divider = { height: "32px", width: "1px", background: "#e2e8f0" };
const workspaceStyle = { display: "flex", maxWidth: "1250px", margin: "40px auto", gap: "40px", padding: "0 20px", alignItems: 'flex-start' };
const configPanel = { width: "340px", position: 'sticky', top: '120px' };
const canvasStyle = { flex: 1 };
const panelSection = { background: "#fff", padding: "24px", borderRadius: "16px", border: "1px solid #e2e8f0", marginBottom: "20px", boxShadow: '0 1px 3px rgba(0,0,0,0.02)' };
const panelHeader = { margin: "0 0 16px 0", fontSize: "0.75rem", color: "#64748b", display: "flex", alignItems: "center", gap: "8px", textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: '800' };
const inputGroup = { marginBottom: "16px", flex: 1 };
const textInput = { width: "100%", padding: "12px", borderRadius: "10px", border: "1px solid #e2e8f0", boxSizing: 'border-box', fontSize: '0.9rem', background: '#fcfcfc' };
const inputLabel = { display: "block", fontSize: "0.75rem", fontWeight: "700", color: "#475569", marginBottom: "8px" };
const flexRow = { display: 'flex', gap: '12px' };
const toggleRow = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', marginBottom: '16px' };

const logoUploadContainer = { width: '100%', height: '100px', border: '2px dashed #e2e8f0', borderRadius: '12px', marginBottom: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', overflow: 'hidden', transition: '0.2s', background: '#fbfcfe' };
const logoPlaceholder = { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', color: '#94a3b8', fontSize: '0.8rem', fontWeight: '600' };
const logoPreview = { width: '100%', height: '100%', objectFit: 'contain', padding: '10px' };

const switchStyle = (active) => ({ width: '36px', height: '20px', background: active ? '#22c55e' : '#cbd5e1', borderRadius: '12px', padding: '2px', transition: '0.3s' });
const switchKnob = (active) => ({ width: '16px', height: '16px', background: '#fff', borderRadius: '50%', transform: active ? 'translateX(16px)' : 'translateX(0)', transition: '0.3s' });
const policyToggle = { display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "6px", background: "#f1f5f9", padding: "6px", borderRadius: "12px" };
const policyBtn = (active, p) => ({ border: "none", padding: "10px 0", borderRadius: "8px", fontSize: "0.65rem", fontWeight: "800", cursor: 'pointer', background: active ? (p === 'strict' ? '#ef4444' : '#0f172a') : "transparent", color: active ? "#fff" : "#64748b", transition: '0.2s' });

const canvasHeader = { display: "flex", justifyContent: "space-between", alignItems: 'center', marginBottom: "32px" };
const qCountBadge = { background: '#e2e8f0', color: '#475569', padding: '2px 10px', borderRadius: '20px', fontSize: '0.8rem', marginLeft: '8px' };
const addActions = { display: "flex", gap: "12px" };
const typeBtn = { display: "flex", color: "#0f172a", alignItems: "center", gap: "8px", background: "#fff", border: "1px solid #e2e8f0", padding: "10px 20px", borderRadius: "10px", cursor: 'pointer', fontWeight: '700', fontSize: '0.85rem', boxShadow: '0 2px 4px rgba(0,0,0,0.04)' };

const qCard = { background: "#fff", padding: "32px", borderRadius: "20px", border: "1px solid #e2e8f0", marginBottom: "24px", boxShadow: '0 4px 6px -1px rgba(0,0,0,0.02)' };
const qCardHeader = { display: "flex", justifyContent: "space-between", marginBottom: "20px", alignItems: 'center' };
const qNumber = { fontWeight: '900', color: '#e2e8f0', fontSize: '1.5rem', fontFamily: 'monospace' };
const categoryWrapper = { display: 'flex', alignItems: 'center', gap: '8px', background: '#f1f5f9', padding: '6px 14px', borderRadius: '30px' };
const categoryInput = { border: 'none', background: 'transparent', fontSize: '0.75rem', fontWeight: '700', color: '#475569', outline: 'none', width: '110px' };
const qTextArea = { width: "100%", minHeight: "100px", padding: "16px", border: "1px solid #e2e8f0", borderRadius: "12px", fontSize: '1.05rem', boxSizing: 'border-box', lineHeight: '1.6', outlineColor: '#0f172a', background: '#fafafa' };
const optionsGrid = { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginTop: '24px' };
const optionInputRow = { display: 'flex', alignItems: 'center', gap: '12px', background: '#fff', padding: '12px 16px', borderRadius: '12px', border: '1px solid #e2e8f0' };
const optionText = { border: 'none', background: 'transparent', width: '100%', fontSize: '0.95rem', outline: 'none', color: '#1e293b' };

const publishBtn = { background: "#22c55e", color: "#fff", border: "none", padding: "12px 28px", borderRadius: "12px", fontWeight: "700", cursor: "pointer", boxShadow: '0 4px 12px rgba(34, 197, 94, 0.2)' };
const importBtn = { background: "#fff", color: "#0f172a", border: "1px solid #e2e8f0", padding: "10px 20px", borderRadius: "12px", fontWeight: "600", cursor: "pointer", display: "flex", alignItems: "center", gap: "8px" };
const iconBtn = { background: "none", border: "none", color: "#64748b", cursor: "pointer", display: "flex", alignItems: "center", gap: "8px", fontWeight: '600' };
const deleteBtn = { color: "#94a3b8", background: "#f8fafc", border: "none", cursor: 'pointer', padding: '8px', borderRadius: '8px' };

const deliveryOverlay = { position: 'fixed', inset: 0, background: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 };
const deliveryCard = { background: '#fff', padding: '48px', borderRadius: '32px', border: '1px solid #e2e8f0', textAlign: 'center', maxWidth: '500px', width: '90%', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.1)' };
const successIcon = { background: '#f0fdf4', width: '90px', height: '90px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px' };
const linkBox = { display: 'flex', alignItems: 'center', gap: '12px', background: '#f1f5f9', padding: '16px', borderRadius: '16px', border: '1px solid #e2e8f0', marginTop: '8px' };
const linkText = { fontSize: '0.85rem', color: '#475569', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', flex: 1, fontWeight: '600' };
const copyActionBtn = { background: "#0f172a", color: "#fff", border: "none", padding: "8px 16px", borderRadius: "10px", fontSize: "0.8rem", fontWeight: "600", cursor: "pointer", display: "flex", alignItems: "center", gap: "6px" };
const btnGroupVertical = { display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '32px' };
const previewBtn = { background: '#0f172a', color: '#fff', border: 'none', padding: '14px', borderRadius: '14px', fontWeight: '600', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' };
const backToDashBtn = { background: 'none', border: 'none', color: '#64748b', fontSize: '0.95rem', fontWeight: '500', cursor: 'pointer', marginTop: '8px' };