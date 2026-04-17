import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { FiMail, FiLock, FiLogIn, FiArrowRight } from "react-icons/fi";
import { authAPI } from "../../services/api";
import { signInWithGoogle } from "../../firebase";

// --- PROFESSIONAL SYMBOL SECTION (RIGHT SIDE) ---
const SymbolVault = () => {
  const symbols = ["∑", "π", "√", "∆", "Ω", "∫", "≈", "∞", "{ }", "log", "%", "θ"];
  // Increased particle count for better density
  const particles = Array.from({ length: 35 });

  return (
    <div style={styles.vaultContainer}>
      
      {/* BACKGROUND LAYER (Deep Blue Gradient) */}
      <div style={styles.vaultOverlay} />

      {/* SYMBOL LAYER - Increased count and visibility */}
      {particles.map((_, i) => (
        <motion.div
          key={i}
          style={{
            ...styles.vaultSymbol,
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
            // Randomize size to add depth
            fontSize: `${Math.random() * (50 - 20) + 20}px`, 
          }}
          animate={{
            y: [0, -60, 0],
            x: [0, 20, 0],
            // High visibility opacity
            opacity: [0.5, 0.9, 0.5], 
          }}
          transition={{
            duration: 7 + Math.random() * 5,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        >
          {symbols[i % symbols.length]}
        </motion.div>
      ))}
      
      {/* CENTERED CONTENT OVERLAY */}
      <div style={styles.centeredVaultContainer}>
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          style={styles.centeredVaultText}
        >
          <div style={styles.miniBadge}>Digital Integrity</div>
          <h2 style={styles.vaultTitle}>Securing Potential</h2>
          <p style={styles.vaultSub}>Advanced AI proctoring designed for the modern student.</p>
        </motion.div>
      </div>
    </div>
  );
};

export default function StudentLogin() {
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const nav = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await authAPI.signin({ email, password: pass });
      const { token, user } = res.data;
      if (user.role !== "student") {
        setError("This portal is for students only. Use the Admin Portal.");
        setLoading(false);
        return;
      }
      localStorage.setItem("auth_token", token);
      localStorage.setItem("current_user", JSON.stringify(user));
      nav("/student/start");
    } catch (err) {
      setError(err.response?.data?.error || "Login failed. Check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError("");
    setLoading(true);
    try {
      const { idToken, name, email: gEmail, photoURL } = await signInWithGoogle();
      const res = await authAPI.providerSignin({ idToken, name, email: gEmail, image_url: photoURL, role: "student" });
      const { token, user } = res.data;
      if (user.role !== "student") {
        setError("This Google account is registered as a teacher. Use the Admin Portal.");
        return;
      }
      localStorage.setItem("auth_token", token);
      localStorage.setItem("current_user", JSON.stringify(user));
      nav("/student/start");
    } catch (err) {
      const code = err?.code || "";
      // User dismissed or cancelled the popup — do nothing, no error shown
      if (
        code === "auth/popup-closed-by-user" ||
        code === "auth/cancelled-popup-request" ||
        code === "auth/popup-blocked"
      ) return;
      setError(err.response?.data?.error || err.message || "Google sign-in failed.");
    } finally {
      setLoading(false); // always runs, even after return in catch
    }
  };

  return (
    <div style={styles.pageContainer}>
      <div style={styles.splitLayout}>
        
        {/* LEFT SECTION: FORM */}
        <div style={styles.formSection}>
          
          {/* MARKY BOT - TOP RIGHT WITH FLOATING ANIMATION */}
          <motion.div 
            style={styles.markyContainer}
            animate={{ y: [0, -12, 0] }}
            transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
          >
            <div style={styles.botSpeech}>Ready to ace it?</div>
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

          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            style={styles.formContainer}
          >
            <div style={styles.logo}>Markify<span style={{color: '#10b981'}}>■</span></div>
            
            <header style={{ marginBottom: '30px' }}>
              <h1 style={styles.mainTitle}>Welcome Back</h1>
              <p style={styles.mainSub}>Access your secure examination portal.</p>
            </header>

            <form onSubmit={handleLogin} style={styles.formElement}>
              <div style={styles.inputGroup}>
                <label style={styles.label}><FiMail /> Institutional Email</label>
                <input
                  type="email"
                  placeholder="name@university.edu"
                  style={styles.input}
                  onChange={e => setEmail(e.target.value)}
                  required
                />
              </div>

              <div style={styles.inputGroup}>
                <label style={styles.label}><FiLock /> Password</label>
                <input
                  type="password"
                  placeholder="••••••••"
                  style={styles.input}
                  onChange={e => setPass(e.target.value)}
                  required
                />
              </div>

              {error && <p style={styles.errorMsg}>{error}</p>}

              <motion.button
                whileHover={{ scale: 1.02, backgroundColor: '#1e3a8a' }}
                whileTap={{ scale: 0.98 }}
                style={{ ...styles.submitBtn, opacity: loading ? 0.7 : 1 }}
                disabled={loading}
              >
                {loading ? "Signing in..." : <>Sign In <FiLogIn /></>}
              </motion.button>

              <div style={styles.divider}><span style={styles.dividerText}>or</span></div>

              <motion.button
                type="button"
                whileHover={{ backgroundColor: '#f8fafc' }}
                whileTap={{ scale: 0.98 }}
                style={{ ...styles.googleBtn, opacity: loading ? 0.7 : 1 }}
                onClick={handleGoogleSignIn}
                disabled={loading}
              >
                <svg width="18" height="18" viewBox="0 0 18 18">
                  <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z"/>
                  <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.258c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z"/>
                  <path fill="#FBBC05" d="M3.964 10.707A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.707V4.961H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.039l3.007-2.332z"/>
                  <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.961L3.964 7.293C4.672 5.163 6.656 3.58 9 3.58z"/>
                </svg>
                Continue with Google
              </motion.button>
            </form>

            <footer style={styles.formFooter}>
              <p style={{fontSize: '0.85rem'}}>New student? <Link to="/student/signup" style={styles.accentLink}>Join now</Link></p>
              <Link to="/admin/login" style={styles.switchLink}>
                Admin Portal <FiArrowRight size={12} />
              </Link>
            </footer>
          </motion.div>
        </div>

        {/* RIGHT SECTION: ANIMATION AREA */}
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
  formSection: { flex: '1', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px', position: 'relative', background: '#fff' },
  formContainer: { maxWidth: '340px', width: '100%', position: 'relative', zIndex: 1 }, 

  // --- MARKY BOT ---
  markyContainer: { position: 'absolute', top: '50px', right: '50px', display: 'flex', alignItems: 'center', gap: '15px' },
  botSpeech: { background: '#fff', padding: '8px 15px', borderRadius: '12px', fontSize: '0.7rem', fontWeight: '800', color: '#1e40af', border: '1px solid #f1f5f9', boxShadow: '0 5px 15px rgba(0,0,0,0.05)' },
  botBody: { width: '45px', height: '38px', background: '#1e40af', borderRadius: '12px 12px 18px 18px', position: 'relative', display: 'flex', justifyContent: 'center' },
  botFace: { width: '32px', height: '18px', background: '#fff', borderRadius: '6px', marginTop: '8px', display: 'flex', alignItems: 'center', justifyContent: 'space-evenly' },
  botEye: { width: '5px', height: '5px', background: '#1e40af', borderRadius: '50%' },
  botAntenna: { position: 'absolute', top: '-8px', width: '3px', height: '8px', background: '#1e40af', borderRadius: '10px' },

  logo: { fontSize: "1.3rem", fontWeight: "900", color: "#0f172a", marginBottom: "40px", letterSpacing: '-1px' },
  mainTitle: { fontSize: '1.8rem', fontWeight: '800', color: '#0f172a', marginBottom: '8px', letterSpacing: '-0.5px' },
  mainSub: { fontSize: '0.9rem', color: '#64748b', lineHeight: '1.5' },
  
  formElement: { display: 'flex', flexDirection: 'column', gap: '22px', marginTop: '25px' },
  inputGroup: { display: 'flex', flexDirection: 'column', gap: '6px' },
  label: { fontSize: '0.65rem', fontWeight: '800', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'flex', alignItems: 'center', gap: '6px' },
  input: { padding: '12px 0', fontSize: '0.95rem', fontWeight: '600', color: '#0f172a', border: 'none', borderBottom: '2px solid #f1f5f9', outline: 'none', background: 'transparent' },
  submitBtn: { backgroundColor: '#1e40af', color: '#fff', padding: '16px', borderRadius: '12px', border: 'none', fontSize: '0.95rem', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', marginTop: '10px', transition: '0.3s' },
  
  divider: { display: 'flex', alignItems: 'center', gap: '12px' },
  dividerText: { fontSize: '0.75rem', color: '#cbd5e1', background: '#fff', padding: '0 8px', whiteSpace: 'nowrap' },
  googleBtn: { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', padding: '13px', borderRadius: '12px', border: '1.5px solid #e2e8f0', background: '#fff', fontSize: '0.9rem', fontWeight: '600', color: '#1e293b', cursor: 'pointer' },
  formFooter: { marginTop: '30px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#64748b' },
  errorMsg: { fontSize: '0.8rem', color: '#ef4444', background: '#fef2f2', padding: '10px 12px', borderRadius: '8px', margin: 0 },
  accentLink: { color: '#1e40af', textDecoration: 'none', fontWeight: '800' },
  switchLink: { fontSize: '0.75rem', color: '#94a3b8', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '4px' },

  // --- ANIMATION SECTION ---
  animationSection: { flex: '1.2', position: 'relative', overflow: 'hidden' },
  vaultContainer: { width: '100%', height: '100%', position: 'relative', background: '#0f172a', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  
  // High Visibility Symbol Styles
  vaultSymbol: { position: 'absolute', fontWeight: '900', color: 'rgba(255, 255, 255, 0.5)', userSelect: 'none', zIndex: 10 },
  
  // Background layer
  vaultOverlay: { 
    position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', 
    background: 'radial-gradient(circle at center, #1737a3 0%, #0f172a 100%)',
    zIndex: 1
  },
  centeredVaultContainer: { textAlign: 'center', padding: '40px', position: 'relative', zIndex: 20 },
  centeredVaultText: { color: '#fff', textShadow: '0 2px 10px rgba(0,0,0,0.3)' }, // Subtly pop the text
  miniBadge: { background: '#10b981', color: '#fff', padding: '5px 12px', borderRadius: '6px', fontSize: '0.6rem', fontWeight: '800', textTransform: 'uppercase', marginBottom: '20px', display: 'inline-block' },
  vaultTitle: { fontSize: '2.5rem', fontWeight: '800', marginBottom: '15px', letterSpacing: '-1.5px' },
  vaultSub: { fontSize: '1rem', color: '#94a3b8', maxWidth: '300px', margin: '0 auto', lineHeight: '1.6', opacity: 1 },
};