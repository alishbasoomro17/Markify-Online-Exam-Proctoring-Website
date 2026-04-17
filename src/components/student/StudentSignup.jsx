import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { FiUser, FiMail, FiLock, FiArrowRight, FiCheckCircle } from "react-icons/fi";
import { authAPI } from "../../services/api";
import { useToast } from "../../context/ToastContext";

// --- PROFESSIONAL SYMBOL SECTION (RIGHT SIDE) ---
const SymbolVault = () => {
  const symbols = ["∑", "π", "√", "∆", "Ω", "∫", "≈", "∞", "{ }", "log", "%", "θ"];
  const particles = Array.from({ length: 35 });

  return (
    <div style={styles.vaultContainer}>
      <div style={styles.vaultOverlay} />
      {particles.map((_, i) => (
        <motion.div
          key={i}
          style={{
            ...styles.vaultSymbol,
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
            fontSize: `${Math.random() * (35 - 16) + 16}px`,
          }}
          animate={{
            y: [0, -40, 0],
            opacity: [0.15, 0.4, 0.15],
          }}
          transition={{
            duration: 10 + Math.random() * 5,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        >
          {symbols[i % symbols.length]}
        </motion.div>
      ))}
      
      <div style={styles.centeredVaultContainer}>
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          style={styles.centeredVaultText}
        >
          <div style={styles.miniBadge}>Join Markify</div>
          <h2 style={styles.vaultTitle}>Start Your Journey</h2>
          <p style={styles.vaultSub}>Join thousands of students in a secure, AI-powered academic environment.</p>
        </motion.div>
      </div>
    </div>
  );
};

export default function StudentSignup() {
  const [formData, setFormData] = useState({ name: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const nav = useNavigate();
  const { show: toast } = useToast();

  const handleSignup = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await authAPI.signup({ ...formData, role: "student" });
      toast("Account created! You can now log in.", "success");
      nav("/student/login");
    } catch (err) {
      setError(err.response?.data?.error || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.pageContainer}>
      <div style={styles.splitLayout}>
        
        {/* LEFT SECTION: FORM */}
        <div style={styles.formSection}>
          
          {/* MARKY BOT - POSITIONED TOP RIGHT AS PER THEME */}
          <motion.div 
            style={styles.markyContainer}
            animate={{ y: [0, -10, 0] }}
            transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
          >
            <div style={styles.botSpeech}>Ready to join?</div>
            <div style={styles.botBody}>
               <div style={styles.botFace}>
                  <motion.span 
                    animate={{ scaleY: [1, 0.1, 1] }} 
                    transition={{ repeat: Infinity, duration: 4, times: [0, 0.1, 0.2] }}
                    style={styles.botEye}
                  ></motion.span>
                  <motion.span 
                    animate={{ scaleY: [1, 0.1, 1] }} 
                    transition={{ repeat: Infinity, duration: 4, times: [0, 0.1, 0.2] }}
                    style={styles.botEye}
                  ></motion.span>
               </div>
               <div style={styles.botAntenna}></div>
            </div>
          </motion.div>

          <div style={styles.formContainer}>
            <div style={styles.logo}>Markify<span style={{color: '#10b981'}}>■</span></div>
            
            <header style={{ marginBottom: '25px' }}>
              <h1 style={styles.mainTitle}>Create Account</h1>
              <p style={styles.mainSub}>Enter your details to register for the portal.</p>
            </header>

            <form onSubmit={handleSignup} style={styles.formElement}>
              <div style={styles.inputGroup}>
                <label style={styles.label}><FiUser /> Full Name</label>
                <input 
                  type="text" 
                  placeholder="John Doe" 
                  style={styles.input}
                  onChange={e => setFormData({...formData, name: e.target.value})}
                  required 
                />
              </div>

              <div style={styles.inputGroup}>
                <label style={styles.label}><FiMail /> Institutional Email</label>
                <input 
                  type="email" 
                  placeholder="name@university.edu" 
                  style={styles.input}
                  onChange={e => setFormData({...formData, email: e.target.value})}
                  required 
                />
              </div>

              <div style={styles.inputGroup}>
                <label style={styles.label}><FiLock /> Access Password</label>
                <input 
                  type="password" 
                  placeholder="••••••••" 
                  style={styles.input}
                  onChange={e => setFormData({...formData, password: e.target.value})}
                  required 
                />
              </div>

              {error && <p style={styles.errorMsg}>{error}</p>}

              <motion.button
                whileHover={{ backgroundColor: '#1e3a8a' }}
                whileTap={{ scale: 0.98 }}
                style={{ ...styles.submitBtn, opacity: loading ? 0.7 : 1 }}
                disabled={loading}
              >
                {loading ? "Creating account..." : <>Create Account <FiCheckCircle /></>}
              </motion.button>
            </form>

            <footer style={styles.formFooter}>
              <p style={{fontSize: '0.85rem'}}>Member already? <Link to="/student/login" style={styles.accentLink}>Log in</Link></p>
              <Link to="/admin/login" style={styles.switchLink}>
                Admin Access <FiArrowRight size={12} />
              </Link>
            </footer>
          </div>
        </div>

        {/* RIGHT SECTION: SYMBOL MOVEMENT */}
        <div style={styles.animationSection}>
          <SymbolVault />
        </div>

      </div>
    </div>
  );
}

const styles = {
  pageContainer: { height: '100vh', width: '100vw', background: '#fff', fontFamily: "'Plus Jakarta Sans', sans-serif", overflow: 'hidden' },
  splitLayout: { display: 'flex', height: '100%', width: '100%' },
  
  // --- FORM SECTION ---
  formSection: { flex: '1', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px', position: 'relative' },
  formContainer: { maxWidth: '340px', width: '100%' },

  markyContainer: { position: 'absolute', top: '50px', right: '50px', display: 'flex', alignItems: 'center', gap: '15px' },
  botSpeech: { background: '#fff', padding: '8px 15px', borderRadius: '12px', fontSize: '0.7rem', fontWeight: '800', color: '#1e40af', border: '1px solid #f1f5f9', boxShadow: '0 5px 15px rgba(0,0,0,0.05)' },
  botBody: { width: '45px', height: '38px', background: '#1e40af', borderRadius: '12px 12px 18px 18px', position: 'relative', display: 'flex', justifyContent: 'center' },
  botFace: { width: '32px', height: '18px', background: '#fff', borderRadius: '6px', marginTop: '8px', display: 'flex', alignItems: 'center', justifyContent: 'space-evenly' },
  botEye: { width: '5px', height: '5px', background: '#1e40af', borderRadius: '50%' },
  botAntenna: { position: 'absolute', top: '-8px', width: '3px', height: '8px', background: '#1e40af', borderRadius: '10px' },

  logo: { fontSize: "1.3rem", fontWeight: "900", color: "#0f172a", marginBottom: "35px", letterSpacing: '-1px' },
  mainTitle: { fontSize: '1.8rem', fontWeight: '800', color: '#0f172a', marginBottom: '8px' },
  mainSub: { fontSize: '0.9rem', color: '#64748b' },
  
  formElement: { display: 'flex', flexDirection: 'column', gap: '20px', marginTop: '20px' },
  inputGroup: { display: 'flex', flexDirection: 'column', gap: '6px' },
  label: { fontSize: '0.65rem', fontWeight: '800', color: '#94a3b8', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '6px' },
  input: { padding: '10px 0', fontSize: '0.95rem', fontWeight: '600', color: '#0f172a', border: 'none', borderBottom: '2px solid #f1f5f9', outline: 'none' },
  submitBtn: { backgroundColor: '#1e40af', color: '#fff', padding: '16px', borderRadius: '12px', border: 'none', fontSize: '0.95rem', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', marginTop: '10px' },
  
  formFooter: { marginTop: '30px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#64748b' },
  errorMsg: { fontSize: '0.8rem', color: '#ef4444', background: '#fef2f2', padding: '10px 12px', borderRadius: '8px', margin: 0 },
  accentLink: { color: '#1e40af', textDecoration: 'none', fontWeight: '800' },
  switchLink: { fontSize: '0.75rem', color: '#94a3b8', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '4px' },

  // --- ANIMATION SECTION ---
  animationSection: { flex: '1.2', position: 'relative', overflow: 'hidden' },
  vaultContainer: { width: '100%', height: '100%', position: 'relative', background: '#0f172a', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  vaultSymbol: { position: 'absolute', fontWeight: '900', color: 'rgba(255, 255, 255, 0.5)', userSelect: 'none', zIndex: 10 },
vaultOverlay: { 
    position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', 
    background: 'radial-gradient(circle at center, #1737a3 0%, #0f172a 100%)',
    zIndex: 1
  },
  centeredVaultContainer: { textAlign: 'center', padding: '40px', position: 'relative', zIndex: 20 },
  centeredVaultText: { color: '#fff' },
  miniBadge: { background: '#10b981', color: '#fff', padding: '5px 12px', borderRadius: '6px', fontSize: '0.6rem', fontWeight: '800', textTransform: 'uppercase', marginBottom: '20px', display: 'inline-block' },
  vaultTitle: { fontSize: '2.5rem', fontWeight: '800', marginBottom: '15px' },
  vaultSub: { fontSize: '1rem', color: '#94a3b8', maxWidth: '300px', margin: '0 auto', lineHeight: '1.6' },
};