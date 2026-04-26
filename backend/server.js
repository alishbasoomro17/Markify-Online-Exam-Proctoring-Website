const express = require("express");
const cors = require("cors");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({
  origin: (origin, cb) => {
    // Allow requests with no origin (mobile apps, curl, Postman)
    // and any local network origin during development
    if (!origin || process.env.NODE_ENV !== "production") return cb(null, true);
    const allowed = (process.env.FRONTEND_URL || "http://192.168.18.11:3000").split(",").map(s => s.trim());
    cb(allowed.includes(origin) ? null : new Error("Not allowed by CORS"), allowed.includes(origin));
  },
  credentials: true,
}));
app.use(express.json());

// Request logger
app.use((req, res, next) => {
  const start = Date.now();
  res.on("finish", () => {
    const ms = Date.now() - start;
    console.log(`[${req.method}] ${req.url} → ${res.statusCode} (${ms}ms)`);
  });
  next();
});

// Routes
app.use("/api/auth", require("./routes/users"));
app.use("/api/exams", require("./routes/exams"));
app.use("/api/questions", require("./routes/questions"));
app.use("/api/submissions", require("./routes/submissions"));

app.get("/api/health", (req, res) => res.json({ status: "ok" }));

app.listen(PORT, () => console.log(`Markify backend running on port ${PORT}`));
