// server.js
const express = require('express');
const multer  = require('multer');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;
const UPLOAD_DIR = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR);

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, UPLOAD_DIR)
  },
  filename: function (req, file, cb) {
    const name = Date.now() + '-' + file.originalname.replace(/\s+/g,'_');
    cb(null, name);
  }
});
const upload = multer({ storage: storage });

app.use('/uploads', express.static(UPLOAD_DIR));
app.use('/public', express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));

const DBPATH = path.join(__dirname, 'database.db');
const db = new sqlite3.Database(DBPATH);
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
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/api/list', (req, res) => {
  db.all("SELECT * FROM surat ORDER BY id ASC", [], (err, rows) => {
    if (err) return res.status(500).json({error: err.message});
    res.json(rows);
  });
});

app.post('/api/add', upload.single('file'), (req, res) => {
  const body = req.body;
  const file = req.file;
  const stmt = db.prepare(`INSERT INTO surat (tanggal_terima, tanggal_surat, nomor_surat, perihal, nomor_petunjuk, nomor_paket, file_path, file_name)
    VALUES (?,?,?,?,?,?,?,?)`);
  stmt.run(body.tanggal_terima || '', body.tanggal_surat || '', body.nomor_surat || '', body.perihal || '', body.nomor_petunjuk || '', body.nomor_paket || '', file ? file.filename : '', file ? file.originalname : '', function(err) {
    if (err) return res.status(500).send(err.message);
    res.redirect('/');
  });
});

app.get('/api/download/:id', (req, res) => {
  const id = req.params.id;
  db.get("SELECT file_path, file_name FROM surat WHERE id=?", [id], (err, row) => {
    if (err) return res.status(500).send(err.message);
    if (!row || !row.file_path) return res.status(404).send('File not found');
    const fp = path.join(UPLOAD_DIR, row.file_path);
    if (!fs.existsSync(fp)) return res.status(404).send('File missing on server');
    res.download(fp, row.file_name);
  });
});

app.post('/api/delete/:id', (req, res) => {
  const id = req.params.id;
  db.get("SELECT file_path FROM surat WHERE id=?", [id], (err, row) => {
    if (err) return res.status(500).send(err.message);
    if (row && row.file_path) {
      const fp = path.join(UPLOAD_DIR, row.file_path);
      if (fs.existsSync(fp)) fs.unlinkSync(fp);
    }
    db.run("DELETE FROM surat WHERE id=?", [id], function(err2) {
      if (err2) return res.status(500).send(err2.message);
      res.redirect('/');
    });
  });
});

app.get('/health', (req, res) => res.send('ok'));

app.listen(PORT, () => {
  console.log('Server running on port', PORT);
});
