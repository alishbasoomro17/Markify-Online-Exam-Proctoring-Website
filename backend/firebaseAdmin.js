const admin = require("firebase-admin");
require("dotenv").config();

if (!admin.apps.length) {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");

  if (
    !projectId || projectId === "your_project_id" ||
    !clientEmail || clientEmail.includes("xxxxx") ||
    !privateKey || privateKey.includes("YOUR_PRIVATE_KEY_HERE")
  ) {
    console.warn("⚠️  Firebase Admin SDK not initialized — service account credentials missing in .env");
    console.warn("   Get them from: Firebase Console → Project Settings → Service Accounts → Generate new private key");
    console.warn("   Fill FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY in your .env file");
  } else {
    try {
      admin.initializeApp({
        credential: admin.credential.cert({ projectId, clientEmail, privateKey }),
      });
      console.log(`✅ Firebase Admin initialized — project: ${projectId}`);
    } catch (err) {
      console.error("❌ Firebase Admin initialization failed —", err.message);
    }
  }
}

module.exports = admin;
