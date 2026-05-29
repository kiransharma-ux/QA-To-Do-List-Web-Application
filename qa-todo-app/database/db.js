const path = require('path');
const fs = require('fs');
const os = require('os');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');

const localDbPath = path.join(__dirname, '..', 'database.sqlite');
const dbPath = process.env.VERCEL ? path.join(os.tmpdir(), 'qa-todo-database.sqlite') : localDbPath;

if (process.env.VERCEL && !fs.existsSync(dbPath) && fs.existsSync(localDbPath)) {
  fs.copyFileSync(localDbPath, dbPath);
}

const db = new sqlite3.Database(dbPath, (error) => {
  if (error) {
    console.error('Database connection failed:', error.message);
    return;
  }

  console.log('Connected to SQLite database.');
});

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      priority TEXT NOT NULL,
      status TEXT NOT NULL,
      due_date TEXT,
      assigned_tester TEXT,
      steps_to_reproduce TEXT,
      expected_result TEXT,
      actual_result TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.all('PRAGMA table_info(users)', (error, columns) => {
    if (error) {
      console.error('Unable to inspect users table:', error.message);
      return;
    }

    const columnNames = columns.map((column) => column.name);
    if (!columnNames.includes('is_active')) {
      db.run('ALTER TABLE users ADD COLUMN is_active INTEGER DEFAULT 1');
    }
  });

  db.all('PRAGMA table_info(tasks)', (error, columns) => {
    if (error) {
      console.error('Unable to inspect tasks table:', error.message);
      return;
    }

    const columnNames = columns.map((column) => column.name);
    if (!columnNames.includes('created_by')) {
      db.run('ALTER TABLE tasks ADD COLUMN created_by INTEGER');
    }

    if (!columnNames.includes('assigned_to')) {
      db.run('ALTER TABLE tasks ADD COLUMN assigned_to INTEGER');
    }
  });

  db.get('SELECT id FROM users WHERE email = ?', ['admin@test.com'], (error, admin) => {
    if (error) {
      console.error('Unable to check default admin:', error.message);
      return;
    }

    if (!admin) {
      const hashedPassword = bcrypt.hashSync('Admin@123', 10);
      db.run(
        'INSERT INTO users (name, email, password, role, is_active) VALUES (?, ?, ?, ?, ?)',
        ['Admin', 'admin@test.com', hashedPassword, 'Admin', 1]
      );
    } else {
      db.run('UPDATE users SET is_active = 1 WHERE email = ?', ['admin@test.com']);
    }
  });
});

module.exports = db;
