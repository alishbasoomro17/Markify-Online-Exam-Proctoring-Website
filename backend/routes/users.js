const express = require("express");
const { pool } = require("../db");
const router = express.Router();
const admin = require("../firebaseAdmin");
const axios = require("axios");
router.use(express.json());

const FIREBASE_API_KEY = "AIzaSyC-oj7ETFpdmOYKhLfyOvWaxR3Ove_dd5k";

// ✅ Signup — Teacher or Student Registration
router.post("/signup", async (req, res) => {
  const { name, email, password, image_url, role } = req.body;
  console.log(`[AUTH] POST /signup → email: ${email} | role: ${role}`);
let userRecord = null;
  try {
    // Step 1: Create Firebase user via Admin SDK
    userRecord = await admin.auth().createUser({ email, password, displayName: name });
    console.log(`[AUTH] Firebase user created → uid: ${userRecord.uid}`);

    // Step 2: Sign in to get an idToken (needed to send verification email)
    const signInResponse = await axios.post(
      `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${FIREBASE_API_KEY}`,
      { email, password, returnSecureToken: true }
    );
    const idToken = signInResponse.data.idToken;
    console.log(`[AUTH] Firebase sign-in OK → sending verification email`);

    // Step 3: Send verification email
    await axios.post(
      `https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=${FIREBASE_API_KEY}`,
      { requestType: "VERIFY_EMAIL", idToken }
    );
    console.log(`[AUTH] Verification email sent → ${email}`);

    // Step 4: Save to MySQL
    await pool.query(
      `INSERT INTO Users (name, email, image_url, role) VALUES (?, ?, ?, ?)`,
      [name, email, image_url || null, role || "student"]
    );
    console.log(`[AUTH] MySQL user saved → email: ${email}`);

    res.status(200).json({ message: "Registered successfully! Please check your email to verify your account before logging in." });
  } catch (err) {
    console.error(`[AUTH] Signup error →`, err.response?.data?.error?.message || err.message);
    // if mysql error occure user could not created in mysql then revert from firebase as well 

if (userRecord && userRecord.uid) {
      console.log(`[AUTH] Reverting: Deleting Firebase user ${userRecord.uid} due to MySQL error.`);
      await admin.auth().deleteUser(userRecord.uid);
    }
    if (err.errorInfo?.code) {
      const msg = err.errorInfo.code === "auth/email-already-exists"
        ? "An account with this email already exists."
        : err.errorInfo.message;
      return res.status(400).json({ error: msg });
    }

    if (err.response?.data?.error?.message) {
      return res.status(400).json({ error: err.response.data.error.message });
    }

    res.status(500).json({ error: err.message });
  }
});

// ✅ Signin
router.post("/signin", async (req, res) => {
  const { email, password } = req.body;
  console.log(`[AUTH] POST /signin → email: ${email}`);

  try {
    const response = await axios.post(
      `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${FIREBASE_API_KEY}`,
      { email, password, returnSecureToken: true }
    );
    const idToken = response.data.idToken;
    console.log(`[AUTH] Firebase sign-in OK → verifying token`);

    const decodedToken = await admin.auth().verifyIdToken(idToken);
    const userRecord = await admin.auth().getUser(decodedToken.uid);  // ← fetch full user

    if (!userRecord.emailVerified) {  // ← check verification
      console.warn(`[AUTH] Signin blocked → email not verified: ${email}`);
      return res.status(403).json({ error: "Email not verified. Please check your inbox before logging in." });
    }

    const [rows] = await pool.query("SELECT * FROM Users WHERE email = ?", [email]);
    if (rows.length === 0) {
      console.warn(`[AUTH] Signin: Firebase user exists but not in MySQL → ${email}`);
      return res.status(404).json({ error: "User not found in database." });
    }

    console.log(`[AUTH] Signin success → user: ${rows[0].id} | role: ${rows[0].role}`);
    res.json({ token: idToken, user: rows[0] });
  } catch (err) {
    
    const fbError = err.response?.data?.error?.message;
    console.error(`[AUTH] Signin error →`, fbError || err.message);

    if (fbError === "CONFIGURATION_NOT_FOUND") {
      return res.status(400).json({
        error: "Email/Password sign-in is not enabled. Go to Firebase Console → Authentication → Sign-in method → Enable Email/Password."
      });
    }
    if (fbError) return res.status(400).json({ error: fbError });
    res.status(500).json({ error: err.message });
  }
});

// ✅ Provider Sign-In (Google / OAuth)
router.post("/provider-signin", async (req, res) => {
  const { idToken, name, email, image_url, role } = req.body;
  console.log(`[AUTH] POST /provider-signin → email: ${email} | role: ${role}`);

  if (!idToken) return res.status(400).json({ error: "idToken is required" });

  try {
    // Verify the Firebase ID token issued by the Google provider
    const decoded = await admin.auth().verifyIdToken(idToken);
    const verifiedEmail = decoded.email || email;
    console.log(`[AUTH] Google token verified → uid: ${decoded.uid} | email: ${verifiedEmail}`);

    // Upsert: create MySQL user on first Google sign-in, return existing user on subsequent ones
    const [rows] = await pool.query("SELECT * FROM Users WHERE email = ?", [verifiedEmail]);
    let dbUser;

    if (rows.length === 0) {
      await pool.query(
        `INSERT INTO Users (name, email, image_url, role) VALUES (?, ?, ?, ?)`,
        [name || decoded.name || verifiedEmail, verifiedEmail, image_url || decoded.picture || null, role || "student"]
      );
      const [newUser] = await pool.query("SELECT * FROM Users WHERE email = ?", [verifiedEmail]);
      dbUser = newUser[0];
      console.log(`[AUTH] New Google user created → id: ${dbUser.id}`);
    } else {
      dbUser = rows[0];
      console.log(`[AUTH] Existing Google user → id: ${dbUser.id} | role: ${dbUser.role}`);
    }

    res.json({ token: idToken, user: dbUser });
  } catch (error) {
    console.error("[AUTH] Provider sign-in error →", error.message);
    res.status(500).json({ error: error.message });
  }
});

// ✅ Forgot Password
router.post("/forgot-password", async (req, res) => {
  const { email } = req.body;

  try {
    await axios.post(
      `https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=${FIREBASE_API_KEY}`,
      { requestType: "PASSWORD_RESET", email }
    );
    res.json({ message: "Password reset link sent" });
  } catch (error) {
    const firebaseError = error?.response?.data?.error?.message || "Unknown error";
    res.status(400).json({ error: firebaseError });
  }
});

// ✅ Logout (revoke Firebase token)
router.post("/logout", async (req, res) => {
  const { userId } = req.body;
  if (!userId) return res.status(400).json({ error: "userId is required" });

  try {
    const [result] = await pool.query("SELECT * FROM Users WHERE id = ?", [userId]);
    if (result.length === 0) return res.status(404).json({ error: "User not found" });
    res.json({ message: "Logout successful!" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ✅ Get User by Email
router.get("/users/status/:email", async (req, res) => {
  const { email } = req.params;
  try {
    const [rows] = await pool.query("SELECT * FROM Users WHERE email = ?", [email]);
    if (rows.length === 0) return res.status(404).json({ error: "User not found" });
    res.json({ user: rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ✅ CRUD
router.post("/users", async (req, res) => {
  const { name, email, image_url, role } = req.body;
  try {
    await pool.query(
      "INSERT INTO Users (name, email, image_url, role) VALUES (?, ?, ?, ?)",
      [name, email, image_url || null, role || "student"]
    );
    res.status(201).json({ message: "User created successfully!" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/users", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT id, name, email, image_url, role, created_at FROM Users");
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/users/:id", async (req, res) => {
  const { id } = req.params;
  try {
    const [rows] = await pool.query(
      "SELECT id, name, email, image_url, role, created_at FROM Users WHERE id = ?",
      [id]
    );
    if (rows.length === 0) return res.status(404).json({ error: "User not found" });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/users/:id/username", async (req, res) => {
  const { id } = req.params;
  const { name } = req.body;
  try {
    await pool.query("UPDATE Users SET name = ? WHERE id = ?", [name, id]);
    res.json({ message: "Username updated successfully!" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/users/:id/image", async (req, res) => {
  const { id } = req.params;
  const { image_url } = req.body;
  try {
    await pool.query("UPDATE Users SET image_url = ? WHERE id = ?", [image_url, id]);
    res.json({ message: "User image updated successfully!" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete("/users/:id", async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query("DELETE FROM Users WHERE id = ?", [id]);
    res.json({ message: "User deleted successfully!" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
