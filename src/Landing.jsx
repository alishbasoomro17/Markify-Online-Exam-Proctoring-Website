import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, useScroll, useTransform } from "framer-motion";
import { 
  FiArrowRight, FiShield, FiCpu, FiBarChart2, 
  FiUser, FiZap, FiLock, FiAlertTriangle, FiLayers,
  FiTwitter, FiLinkedin, FiGithub, FiChevronRight
} from "react-icons/fi";

// --- ANIMATION VARIANTS ---
const fadeInUp = {
  initial: { opacity: 0, y: 30 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true },
  transition: { duration: 0.6, ease: "easeOut" }
};

const staggerContainer = {
  initial: {},
  whileInView: { transition: { staggerChildren: 0.1 } }
};

// --- UPDATED: BOLDER FLOATING BACKGROUND ---
const FloatingBackground = () => {
  const symbols = ["+", "−", "?", "√", "π", "Σ", "{ }", "∆", "X", "%"];
  const particles = Array.from({ length: 22 }); // Increased count slightly

  return (
    <div style={styles.animationWrapper}>
      {particles.map((_, i) => {
        // Randomize colors for a dynamic look
        const colors = ["#1e40af", "#3b82f6", "#94a3b8", "#10b981"];
        const randomColor = colors[i % colors.length];
        
        return (
          <motion.div
            key={i}
            style={{
              ...styles.floatingSymbol,
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              fontSize: `${Math.random() * (60 - 25) + 25}px`, // Larger scale
              color: randomColor,
            }}
            animate={{
              y: [0, -60, 0],
              x: [0, 30, 0],
              rotate: [0, 180, 0],
            }}
            transition={{
              duration: 8 + Math.random() * 7,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            whileHover={{ 
              scale: 1.8, 
              color: "#0f172a", 
              opacity: 1,
              filter: "drop-shadow(0px 10px 15px rgba(0,0,0,0.1))" 
            }}
            drag
            dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
            dragElastic={0.7}
          >
            {symbols[i % symbols.length]}
          </motion.div>
        );
      })}
    </div>
  );
};

export default function LandingPage() {
  const nav = useNavigate();
  const [isScrolled, setIsScrolled] = useState(false);
  const { scrollYProgress } = useScroll();
  
  const y1 = useTransform(scrollYProgress, [0, 1], [0, -200]);
  const y2 = useTransform(scrollYProgress, [0, 1], [0, -500]);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 50);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div style={styles.container}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
        * { scroll-behavior: smooth; }
        .nav-link:hover { color: #1e40af !important; }
      `}</style>

      {/* --- NAVIGATION --- */}
      <motion.nav 
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        style={{...styles.navbar, ...(isScrolled ? styles.navbarScrolled : {})}}
      >
        <div style={styles.sectionInnerNav}>
          <div style={styles.logo}>Markify<span style={{color: '#10b981'}}>■</span></div>
          <div style={styles.navLinks}>
            <button onClick={() => nav("/student/login")} style={styles.ghostBtn} className="nav-link">Login As Student</button>
            <motion.button 
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => nav("/admin/login")} 
              style={styles.primaryBtn}
            >
              Create Exam
            </motion.button>
          </div>
        </div>
      </motion.nav>

      {/* --- HERO SECTION --- */}
      <section style={styles.heroSection}>
        <FloatingBackground />
        
        <motion.div 
          style={{...styles.sectionInner, y: y1, position: 'relative', zIndex: 2}}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          <div style={styles.badgeHero}>
            <FiShield style={{ color: '#1e40af' }} /> 
            <span>Enterprise-Grade Proctoring</span>
          </div>
          <h1 style={styles.heroTitle}>
            Smart, Secure & <br />
            <span style={styles.gradientText}>Intelligent</span> Assessments.
          </h1>
          <p style={styles.heroSub}>
            Reimagine digital integrity with AI-powered monitoring and real-time behavioral analytics designed for the modern classroom.
          </p>
          <div style={styles.ctaGroup}>
            <motion.button 
              whileHover={{ scale: 1.05, boxShadow: "0 20px 40px rgba(30,64,175,0.2)" }}
              whileTap={{ scale: 0.95 }}
              onClick={() => nav("/admin/create-exam")} 
              style={styles.largeBtn}
            >
              Create Secure Exam <FiArrowRight />
            </motion.button>
            <motion.button 
              whileHover={{ backgroundColor: "rgba(30,64,175,0.05)" }}
              onClick={() => nav("/student/join-exam")} 
              style={styles.outlineBtn}
            >
              Take Your Exam
            </motion.button>
          </div>
        </motion.div>
      </section>

      {/* --- WHAT IS MARKY? --- */}
      <section style={styles.whiteSection}>
        <div style={styles.sectionInner}>
          <div style={styles.twoColumn}>
            <motion.div style={{flex: 1.2}} {...fadeInUp}>
              <h2 style={styles.sectionTitle}>The Future of <br/>Exam Integrity</h2>
              <p style={styles.bodyText}>Markify isn't just a proctoring tool—it's a comprehensive ecosystem that bridges the gap between remote flexibility and academic rigor.</p>
              
              <div style={styles.featureGrid}>
                {[
                  { icon: <FiCpu />, title: "AI Behavior", desc: "Live gaze and motion tracking" },
                  { icon: <FiLock />, title: "Lockdown", desc: "Total browser environment control" },
                  { icon: <FiBarChart2 />, title: "Analytics", desc: "Deep integrity scoring" },
                  { icon: <FiLayers />, title: "Scalable", desc: "Built for 10k+ concurrent users" }
                ].map((item, idx) => (
                  <div key={idx} style={styles.featureItem}>
                    <div style={styles.featureIcon}>{item.icon}</div>
                    <div>
                      <div style={{fontWeight: 700}}>{item.title}</div>
                      <div style={{fontSize: '0.85rem', color: '#64748b'}}>{item.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>

            <motion.div 
              style={{...styles.markyVisualContainer, y: y2}}
              initial={{ scale: 0.8, opacity: 0 }}
              whileInView={{ scale: 1, opacity: 1 }}
              viewport={{ once: true }}
            >
              <div style={styles.markyCard}>
                <div style={styles.markyEyeRow}>
                  <motion.div 
                    animate={{ scaleY: [1, 0.1, 1] }} 
                    transition={{ repeat: Infinity, duration: 3, times: [0, 0.1, 0.2] }}
                    style={styles.markyEye} 
                  />
                  <motion.div 
                    animate={{ scaleY: [1, 0.1, 1] }} 
                    transition={{ repeat: Infinity, duration: 3, times: [0, 0.1, 0.2] }}
                    style={styles.markyEye} 
                  />
                </div>
                <motion.div 
                  animate={{ top: ["0%", "90%", "0%"] }}
                  transition={{ repeat: Infinity, duration: 4, ease: "linear" }}
                  style={styles.scannerLine} 
                />
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* --- CHALLENGES --- */}
      <section style={styles.graySection}>
        <div style={styles.sectionInner}>
          <motion.div style={{textAlign: 'center', marginBottom: '80px'}} {...fadeInUp}>
            <h2 style={styles.sectionTitle}>Built for Trust</h2>
            <p style={styles.sectionSub}>Traditional systems fall short in digital environments. We close the gaps.</p>
          </motion.div>

          <motion.div variants={staggerContainer} initial="initial" whileInView="whileInView" viewport={{ once: true }} style={styles.grid3}>
            {[
              { icon: <FiAlertTriangle color="#3b82f6" />, title: "Anti-Cheating", desc: "Advanced detection for tab switching, secondary devices, and AI aids." },
              { icon: <FiUser color="#3b82f6" />, title: "Identity Vault", desc: "Biometric verification ensures the right person is behind the screen." },
              { icon: <FiZap color="#3b82f6" />, title: "Instant Flagging", desc: "Automated triggers alert proctors to suspicious patterns in milliseconds." }
            ].map((card, i) => (
              <motion.div key={i} variants={fadeInUp} whileHover={{ y: -10 }} style={styles.infoCard}>
                <div style={styles.cardIconBox}>{card.icon}</div>
                <h3 style={{fontSize: '1.4rem', marginBottom: '15px'}}>{card.title}</h3>
                <p style={{color: '#64748b', lineHeight: '1.6'}}>{card.desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* --- PROCESS --- */}
      <section style={styles.whiteSection}>
        <div style={styles.sectionInner}>
          <h2 style={{...styles.sectionTitle, textAlign: 'center'}}>The Smart Workflow</h2>
          <div style={styles.processFlow}>
            {["Design", "Deploy", "Proctor", "Audit"].map((step, i) => (
              <motion.div key={i} initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }} style={styles.stepItem}>
                <div style={styles.stepNumber}>{i+1}</div>
                <h4 style={{fontWeight: '700'}}>{step}</h4>
                {i < 3 && <FiChevronRight style={styles.stepArrow} />}
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* --- FOOTER --- */}
      <footer style={styles.footerContainer}>
        <div style={styles.sectionInner}>
          <div style={styles.footerGrid}>
            <div style={styles.footerBrand}>
              <div style={{...styles.logo, color: '#fff', marginBottom: '25px'}}>Markify<span style={{color: '#10b981'}}>■</span></div>
              <p style={{color: '#94a3b8', lineHeight: '1.8', maxWidth: '300px'}}>Defining the gold standard for digital academic integrity across the globe.</p>
              <div style={styles.socialIcons}>
                <motion.div whileHover={{ y: -3, color: '#fff' }}><FiTwitter /></motion.div>
                <motion.div whileHover={{ y: -3, color: '#fff' }}><FiLinkedin /></motion.div>
                <motion.div whileHover={{ y: -3, color: '#fff' }}><FiGithub /></motion.div>
              </div>
            </div>
            <div style={styles.footerLinksGroup}>
              <div style={styles.linkCol}>
                <h4 style={styles.footerHead}>Platform</h4>
                {['Features', 'Security', 'Pricing', 'API'].map(link => (
                  <motion.a key={link} whileHover={{ x: 5 }} href="#" style={styles.fLink}>{link}</motion.a>
                ))}
              </div>
              <div style={styles.linkCol}>
                <h4 style={styles.footerHead}>Company</h4>
                {['About Us', 'Careers', 'Contact', 'Blog'].map(link => (
                  <motion.a key={link} whileHover={{ x: 5 }} href="#" style={styles.fLink}>{link}</motion.a>
                ))}
              </div>
            </div>
          </div>
          <div style={styles.footerBottom}>
            <p>© 2026 Markify AI. All rights reserved.</p>
            <div style={{display: 'flex', gap: '30px'}}>
              <a href="#" style={styles.fLink}>Privacy Policy</a>
              <a href="#" style={styles.fLink}>Terms</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

const styles = {
  container: { fontFamily: "'Plus Jakarta Sans', sans-serif", color: "#0f172a", backgroundColor: '#fff', overflowX: 'hidden' },
  navbar: { position: "fixed", width: "100%", top: 0, zIndex: 1000, padding: "25px 0", transition: '0.4s all' },
  navbarScrolled: { background: "rgba(255,255,255,0.85)", backdropFilter: "blur(20px)", borderBottom: "1px solid rgba(0,0,0,0.05)", padding: "15px 0" },
  sectionInnerNav: { maxWidth: "1300px", margin: "0 auto", display: "flex", justifyContent: "space-between", alignItems: 'center', padding: "0 40px" },
  logo: { fontSize: "1.6rem", fontWeight: "800", color: "#0f172a", letterSpacing: '-1px', display: 'flex', alignItems: 'center', gap: '2px' },
  navLinks: { display: "flex", gap: "20px", alignItems: 'center' },
  
  // HERO & BACKGROUND STYLES
  heroSection: { position: 'relative', padding: "220px 0 140px 0", textAlign: "center", background: "radial-gradient(circle at 50% 0%, #f1f5f9 0%, #ffffff 70%)", overflow: 'hidden' },
  animationWrapper: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', overflow: 'hidden', pointerEvents: 'none', zIndex: 1 },
  floatingSymbol: { position: 'absolute', fontWeight: '900', userSelect: 'none', opacity: 0.6, pointerEvents: 'auto', cursor: 'grab', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  
  sectionInner: { maxWidth: "1100px", margin: "0 auto", padding: "0 25px" },
  badgeHero: { display: "inline-flex", alignItems: "center", gap: "10px", background: "#f1f5f9", border: "1px solid #e2e8f0", color: "#475569", padding: "10px 20px", borderRadius: "100px", fontWeight: "600", marginBottom: "35px", fontSize: '0.9rem' },
  heroTitle: { fontSize: "clamp(2.5rem, 8vw, 5rem)", fontWeight: "800", lineHeight: "1.1", marginBottom: "30px", letterSpacing: '-3px', color: '#0f172a' },
  gradientText: { background: "linear-gradient(135deg, #1e40af 0%, #3b82f6 100%)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" },
  heroSub: { fontSize: "1.25rem", color: "#64748b", maxWidth: "680px", margin: "0 auto 50px auto", lineHeight: '1.7' },
  ctaGroup: { display: "flex", gap: "15px", justifyContent: "center" },
  
  whiteSection: { padding: "120px 0", overflow: 'hidden' },
  graySection: { padding: "120px 0", background: "#f8fafc" },
  twoColumn: { display: "flex", gap: "100px", alignItems: "center", flexWrap: "wrap" },
  sectionTitle: { fontSize: "3rem", fontWeight: "800", marginBottom: "30px", letterSpacing: '-1.5px', lineHeight: 1.2 },
  sectionSub: { fontSize: '1.2rem', color: '#64748b', maxWidth: '600px', margin: '0 auto' },
  bodyText: { fontSize: '1.2rem', color: '#475569', lineHeight: '1.8', marginBottom: '40px' },
  
  featureGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "30px" },
  featureItem: { display: "flex", gap: "15px", alignItems: "start" },
  featureIcon: { width: "40px", height: "40px", borderRadius: "10px", background: "#eff6ff", color: "#1e40af", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.2rem", flexShrink: 0 },
  
  grid3: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "40px" },
  infoCard: { padding: "50px 40px", background: "#fff", borderRadius: "32px", border: "1px solid #e2e8f0" },
  cardIconBox: { width: "60px", height: "60px", background: "#f0f9ff", borderRadius: "18px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.8rem", marginBottom: "25px" },
  
  processFlow: { display: "flex", justifyContent: "center", gap: "20px", marginTop: "80px", flexWrap: 'wrap' },
  stepItem: { display: "flex", alignItems: "center", gap: "15px", background: "#fff", padding: "15px 25px", borderRadius: "100px", border: "1px solid #e2e8f0" },
  stepNumber: { width: "32px", height: "32px", background: "#0f172a", color: "#fff", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.9rem", fontWeight: "700" },
  stepArrow: { color: "#cbd5e1", fontSize: "1.2rem" },

  markyVisualContainer: { flex: 0.8, display: "flex", justifyContent: "center", position: 'relative' },
  markyCard: { width: "280px", height: "280px", background: "#1e40af", borderRadius: "70px", position: "relative", boxShadow: '0 40px 80px rgba(30,64,175,0.25)', overflow: 'hidden' },
  markyEyeRow: { display: "flex", justifyContent: "center", gap: "50px", marginTop: "100px" },
  markyEye: { width: "30px", height: "30px", background: "#fff", borderRadius: "50%" },
  scannerLine: { position: "absolute", width: "100%", height: "4px", background: "rgba(255,255,255,0.4)", boxShadow: "0 0 20px rgba(255,255,255,0.5)", left: 0 },

  largeBtn: { padding: "18px 36px", background: "#1e40af", color: "#fff", border: "none", borderRadius: "14px", fontWeight: "700", cursor: "pointer", fontSize: "1.1rem", display: 'flex', alignItems: 'center', gap: '12px' },
  outlineBtn: { padding: "18px 36px", background: "transparent", border: "2px solid #e2e8f0", borderRadius: "14px", fontWeight: "700", cursor: "pointer", fontSize: "1.1rem", color: '#0f172a' },
  primaryBtn: { background: "#1e40af", color: "#fff", border: "none", padding: "12px 24px", borderRadius: "10px", fontWeight: "700", cursor: "pointer" },
  ghostBtn: { background: "transparent", border: "none", color: "#64748b", fontWeight: "600", cursor: "pointer", padding: "12px 20px" },
  
  footerContainer: { background: "#0f172a", color: "#fff", padding: "100px 0 60px 0" },
  footerGrid: { display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "60px", marginBottom: "80px" },
  footerBrand: { flex: "1.5" },
  socialIcons: { display: 'flex', gap: '20px', marginTop: '35px', fontSize: '1.4rem', color: '#64748b', cursor: 'pointer' },
  footerLinksGroup: { flex: "2", display: "flex", justifyContent: "space-around", flexWrap: "wrap", gap: "40px" },
  linkCol: { display: "flex", flexDirection: "column", gap: "18px" },
  footerHead: { fontSize: "1rem", fontWeight: "700", marginBottom: "10px", color: "#fff", textTransform: 'uppercase', letterSpacing: '1px' },
  fLink: { color: "#94a3b8", textDecoration: "none", fontSize: "1rem", display: 'block', transition: '0.2s' },
  footerBottom: { borderTop: "1px solid rgba(255,255,255,0.05)", paddingTop: "40px", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "20px", color: "#475569", fontSize: "0.95rem" }
};