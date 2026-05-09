const app = require("./app");
const env = require("./config/env");
const db = require("./config/db");

let dbReady = false;

async function ensureAdminSchema() {
  await db.query(
    "ALTER TABLE users ADD COLUMN IF NOT EXISTS is_admin BOOLEAN NOT NULL DEFAULT FALSE"
  );

  await db.query(
    `UPDATE users
     SET is_admin = TRUE
     WHERE id = (
       SELECT id
       FROM users
       ORDER BY id ASC
       LIMIT 1
     )
     AND NOT EXISTS (SELECT 1 FROM users WHERE is_admin = TRUE)`
  );
}

async function checkDatabaseConnection() {
  try {
    await db.query("SELECT 1");
    await ensureAdminSchema();
    if (!dbReady) {
      dbReady = true;
      console.log("Database connection established.");
    }
  } catch (error) {
    dbReady = false;
    console.error("Database connection unavailable. Retrying in 5s...");
    setTimeout(checkDatabaseConnection, 5000);
  }
}

function startServer() {
  app.listen(env.port, () => {
    console.log(`Backend running on http://localhost:${env.port}`);
    checkDatabaseConnection();
  });
}

startServer();
