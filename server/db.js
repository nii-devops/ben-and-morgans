'use strict';

const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');

const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const db = new Database(path.join(dataDir, 'leads.db'));

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS leads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT NOT NULL,
    service TEXT NOT NULL,
    message TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

// All statements below use "?" placeholders bound by better-sqlite3.
// Values are never concatenated into SQL text, which is what makes
// this immune to SQL injection regardless of what a client submits.
const insertStmt = db.prepare(
  `INSERT INTO leads (name, phone, email, service, message) VALUES (?, ?, ?, ?, ?)`
);

function insertLead({ name, phone, email, service, message }) {
  const info = insertStmt.run(name, phone, email, service, message);
  return info.lastInsertRowid;
}

module.exports = { db, insertLead };
