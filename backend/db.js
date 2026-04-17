const mysql = require("mysql2/promise");
require("dotenv").config();

// Singleton — Node's module cache guarantees this runs only once
let pool;

function getPool() {
  if (!pool) {
    pool = mysql.createPool({
      host: process.env.DB_HOST || "localhost",
      user: process.env.DB_USER || "root",
      password: process.env.DB_PASSWORD || "",
      database: process.env.DB_NAME || "markify_db",
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
    });

    // Test connection on first creation and print status
    pool.getConnection()
      .then((conn) => {
        console.log(
          `✅ MySQL connected — host: ${process.env.DB_HOST || "localhost"} | db: ${process.env.DB_NAME || "markify_db"}`
        );
        conn.release();
      })
      .catch((err) => {
        console.error(`❌ MySQL connection failed — ${err.message}`);
        process.exit(1); // crash early so the problem is visible immediately
      });
  }

  return pool;
}

module.exports = { pool: getPool() };
