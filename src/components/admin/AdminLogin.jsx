import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { FiMail, FiLock, FiLogIn, FiArrowRight, FiShield, FiActivity } from "react-icons/fi";

// --- ADMIN SECURITY VISUALS (RIGHT SIDE) ---
const AdminVisualVault = () => {
  const icons = [<FiShield />, "◈", "⚙", "☊", "⌗", "⚿", <FiActivity />];
  const particles = Array.from({ length: 20 });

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
            fontSize: `${Math.random() * (35 - 18) + 18}px`,
          }}
          animate={{
            y: [0, -40, 0],
            opacity: [0.1, 0.4, 0.1],
          }}
          transition={{
            duration: 10 + Math.random() * 5,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        >
          {icons[i % icons.length]}
        </motion.div>
      ))}
      
      <div style={styles.centeredVaultContainer}>
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          style={styles.centeredVaultText}
        >
          <div style={styles.adminBadge}>Authorized Personnel</div>
          <h2 style={styles.vaultTitle}>Institution Control</h2>
          <p style={styles.vaultSub}>Manage assessments and monitor live integrity from your central hub.</p>
        </motion.div>
      </div>
    </div>
  );
};

export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const nav = useNavigate();

  const handleLogin = (e) => {
    e.preventDefault();
    const db = JSON.parse(localStorage.getItem("users_db") || "[]");
    const user = db.find(u => u.email === email && u.password === pass && u.role === "admin");

    if (user) {
      localStorage.setItem("current_user", JSON.stringify(user));
      nav("/admin/dashboard");
    } else {
      alert("Invalid Admin Credentials");
    }
  };

  return (
    <div style={styles.pageContainer}>
      <div style={styles.splitLayout}>
        
        {/* LEFT SECTION: LOGIN FORM */}
        <div style={styles.formSection}>
          
          {/* MARKY BOT - ADMIN THEME */}
          <motion.div 
            style={styles.markyContainer}
            animate={{ y: [0, -10, 0] }}
            transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
          >
            <div style={styles.botSpeech}>Awaiting commands.</div>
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
            <div style={styles.logo}>Markify<span style={{color: '#3b82f6'}}> Admin</span></div>
            
            <header style={{ marginBottom: '30px' }}>
              <h1 style={styles.mainTitle}>Access Portal</h1>
              <p style={styles.mainSub}>Verify your administrative credentials.</p>
            </header>

            <form onSubmit={handleLogin} style={styles.formElement}>
              <div style={styles.inputGroup}>
                <label style={styles.label}><FiMail /> Admin Email</label>
                <input 
                  type="email" 
                  placeholder="admin@institution.edu" 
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

              <motion.button 
                whileHover={{ backgroundColor: '#1e293b' }}
                whileTap={{ scale: 0.98 }}
                style={styles.submitBtn}
              >
                Enter Dashboard <FiLogIn />
              </motion.button>
            </form>

            <footer style={styles.formFooter}>
              <p style={{fontSize: '0.85rem'}}>Need access? <Link to="/admin/signup" style={styles.accentLink}>Register</Link></p>
              <Link to="/student/login" style={styles.switchLink}>
                Student Portal <FiArrowRight size={12} />
              </Link>
            </footer>
          </div>
        </div>

        {/* RIGHT SECTION: VISUALS */}
        <div style={styles.animationSection}>
          <AdminVisualVault />
        </div>

      </div>
    </div>
  );
}

const styles = {
  pageContainer: { height: '100vh', width: '100vw', background: '#fff', fontFamily: "'Plus Jakarta Sans', sans-serif", overflow: 'hidden' },
  splitLayout: { display: 'flex', height: '100%', width: '100%' },
  
  formSection: { flex: '1', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px', position: 'relative' },
  formContainer: { maxWidth: '340px', width: '100%' },

  markyContainer: { position: 'absolute', top: '50px', right: '50px', display: 'flex', alignItems: 'center', gap: '15px' },
  botSpeech: { background: '#fff', padding: '8px 15px', borderRadius: '12px', fontSize: '0.7rem', fontWeight: '800', color: '#0f172a', border: '1px solid #f1f5f9', boxShadow: '0 5px 15px rgba(0,0,0,0.05)' },
  botBody: { width: '45px', height: '38px', background: '#0f172a', borderRadius: '12px 12px 18px 18px', position: 'relative', display: 'flex', justifyContent: 'center' },
  botFace: { width: '32px', height: '18px', background: '#fff', borderRadius: '6px', marginTop: '8px', display: 'flex', alignItems: 'center', justifyContent: 'space-evenly' },
  botEye: { width: '5px', height: '5px', background: '#0f172a', borderRadius: '50%' },
  botAntenna: { position: 'absolute', top: '-8px', width: '3px', height: '8px', background: '#0f172a', borderRadius: '10px' },

  logo: { fontSize: "1.3rem", fontWeight: "900", color: "#0f172a", marginBottom: "40px", letterSpacing: '-1px' },
  mainTitle: { fontSize: '1.8rem', fontWeight: '800', color: '#0f172a', marginBottom: '8px' },
  mainSub: { fontSize: '0.9rem', color: '#64748b' },
  
  formElement: { display: 'flex', flexDirection: 'column', gap: '22px', marginTop: '25px' },
  inputGroup: { display: 'flex', flexDirection: 'column', gap: '6px' },
  label: { fontSize: '0.65rem', fontWeight: '800', color: '#94a3b8', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '6px' },
  input: { padding: '12px 0', fontSize: '0.95rem', fontWeight: '600', color: '#0f172a', border: 'none', borderBottom: '2px solid #f1f5f9', outline: 'none' },
  submitBtn: { backgroundColor: '#0f172a', color: '#fff', padding: '16px', borderRadius: '12px', border: 'none', fontSize: '0.95rem', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' },
  
  formFooter: { marginTop: '30px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#64748b' },
  accentLink: { color: '#3b82f6', textDecoration: 'none', fontWeight: '800' },
  switchLink: { fontSize: '0.75rem', color: '#94a3b8', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '4px' },

  animationSection: { flex: '1.2', position: 'relative', overflow: 'hidden' },
  vaultContainer: { width: '100%', height: '100%', position: 'relative', background: '#020617', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  vaultSymbol: { position: 'absolute', color: 'rgba(255, 255, 255, 0.35)', userSelect: 'none', zIndex: 5 },
  vaultOverlay: { 
    position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', 
    background: 'radial-gradient(circle at center, rgba(30, 58, 138, 0.15) 0%, #020617 100%)',
    zIndex: 1
  },
  centeredVaultContainer: { textAlign: 'center', padding: '40px', position: 'relative', zIndex: 10 },
  centeredVaultText: { color: '#fff' },
  adminBadge: { background: '#3b82f6', color: '#fff', padding: '5px 12px', borderRadius: '6px', fontSize: '0.6rem', fontWeight: '800', textTransform: 'uppercase', marginBottom: '20px', display: 'inline-block' },
  vaultTitle: { fontSize: '2.5rem', fontWeight: '800', marginBottom: '15px' },
  vaultSub: { fontSize: '1rem', color: '#94a3b8', maxWidth: '300px', margin: '0 auto', lineHeight: '1.6' },
};