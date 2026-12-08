const Database = require("better-sqlite3");
const fs = require("fs");
const path = require("path");

// Use the existing SQLite database shared with the project.
const dbPath = path.resolve(
  __dirname,
  "../../src/lib/salon_management.sqlite"
);

if (!fs.existsSync(dbPath)) {
  throw new Error(
    `SQLite database not found at: ${dbPath}. Keep the existing src/lib/salon_management.sqlite file in place.`
  );
}

const db = new Database(dbPath);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

module.exports = db;
