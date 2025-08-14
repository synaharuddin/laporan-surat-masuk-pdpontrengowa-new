// init_db.js
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const dbPath = path.join(__dirname, 'database.db');
const db = new sqlite3.Database(dbPath);
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS surat (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tanggal_terima TEXT,
    tanggal_surat TEXT,
    nomor_surat TEXT,
    perihal TEXT,
    nomor_petunjuk TEXT,
    nomor_paket TEXT,
    file_path TEXT,
    file_name TEXT
  )`);
  console.log('Database initialized at', dbPath);
});
db.close();
