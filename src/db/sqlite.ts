import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

let dbInstance: DatabaseSync | null = null;

function resolveWritableDataDir(): string {
  const localDir = path.join(process.cwd(), "data");
  if (!process.env.VERCEL) {
    try {
      fs.mkdirSync(localDir, { recursive: true });
      return localDir;
    } catch {
      // Fall through to OS temp dir if filesystem is read-only
    }
  }
  const tmpDir = path.join(os.tmpdir(), "likhalab-data");
  fs.mkdirSync(tmpDir, { recursive: true });
  return tmpDir;
}

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;

  const dataDir = resolveWritableDataDir();
  const dbPath = path.join(dataDir, "likhalab.db");

  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('student', 'teacher', 'guest')),
      grade_level INTEGER NOT NULL DEFAULT 3,
      preferred_language TEXT NOT NULL DEFAULT 'en',
      avatar_id TEXT NOT NULL DEFAULT 'tala-star',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS lesson_progress (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      module_id TEXT NOT NULL,
      lesson_id TEXT NOT NULL,
      competency_code TEXT NOT NULL,
      xp_earned INTEGER NOT NULL DEFAULT 0,
      score_pct INTEGER NOT NULL DEFAULT 0,
      completed INTEGER NOT NULL DEFAULT 0,
      time_spent_sec INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (user_id, module_id, lesson_id)
    );

    CREATE TABLE IF NOT EXISTS quiz_attempts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      module_id TEXT NOT NULL,
      lesson_id TEXT NOT NULL,
      competency_code TEXT NOT NULL,
      correct_count INTEGER NOT NULL,
      total_count INTEGER NOT NULL,
      score_pct INTEGER NOT NULL,
      difficulty_level TEXT NOT NULL DEFAULT 'standard',
      mode TEXT NOT NULL DEFAULT 'untimed',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS user_badges (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      badge_id TEXT NOT NULL,
      awarded_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (user_id, badge_id)
    );

    CREATE TABLE IF NOT EXISTS custom_lessons (
      id TEXT PRIMARY KEY,
      teacher_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      module_id TEXT NOT NULL,
      title TEXT NOT NULL,
      grade_level INTEGER NOT NULL,
      competency_code TEXT NOT NULL,
      objectives_json TEXT NOT NULL,
      guide_text TEXT NOT NULL,
      quiz_json TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS saved_artworks (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      kind TEXT NOT NULL CHECK (kind IN ('animal_drawing', 'air_canvas')),
      title TEXT NOT NULL,
      recognized_label TEXT,
      confidence REAL,
      image_data_url TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  seedInitialClassroomData(db);
  dbInstance = db;
  return db;
}

function seedInitialClassroomData(db: DatabaseSync): void {
  const countRow = db.prepare("SELECT COUNT(*) as c FROM users").get() as { c: number };
  if (countRow.c > 0) return;

  const insertUser = db.prepare(
    "INSERT OR IGNORE INTO users (id, name, role, grade_level, preferred_language, avatar_id) VALUES (?, ?, ?, ?, ?, ?)"
  );
  insertUser.run("student-maya", "Maya Santos", "student", 3, "en", "tala-star");
  insertUser.run("student-leo", "Leo Reyes", "student", 4, "fil", "eagle-scout");
  insertUser.run("guest-explorer", "Guest Explorer", "guest", 3, "en", "tala-star");
  insertUser.run("teacher-clara", "Teacher Clara", "teacher", 4, "en", "tala-mentor");

  // Seed realistic initial progress so Teacher Dashboard & Progress Center immediately reflect real DB rows
  const insertProgress = db.prepare(
    "INSERT OR IGNORE INTO lesson_progress (id, user_id, module_id, lesson_id, competency_code, xp_earned, score_pct, completed, time_spent_sec) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
  );
  insertProgress.run("p-1", "student-maya", "anatomy", "anatomy-body-systems", "S4LT-IIa-b-1", 80, 90, 1, 420);
  insertProgress.run("p-2", "student-maya", "math", "math-air-writing", "M1NS-IIa-23", 65, 85, 1, 360);
  insertProgress.run("p-3", "student-leo", "geography", "geo-3d-earth", "AP4AAB-Ia-1", 70, 80, 1, 480);
  insertProgress.run("p-4", "student-leo", "math", "math-fractions", "M3NS-IIIa-63", 30, 52, 0, 290);

  const insertAttempt = db.prepare(
    "INSERT OR IGNORE INTO quiz_attempts (id, user_id, module_id, lesson_id, competency_code, correct_count, total_count, score_pct, difficulty_level, mode) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
  );
  insertAttempt.run("qa-1", "student-maya", "anatomy", "anatomy-body-systems", "S4LT-IIa-b-1", 3, 3, 100, "standard", "untimed");
  insertAttempt.run("qa-2", "student-maya", "math", "math-air-writing", "M1NS-IIa-23", 2, 3, 67, "standard", "untimed");
  insertAttempt.run("qa-3", "student-leo", "geography", "geo-3d-earth", "AP4AAB-Ia-1", 2, 2, 100, "standard", "timed");
  insertAttempt.run("qa-4", "student-leo", "math", "math-fractions", "M3NS-IIIa-63", 1, 3, 33, "easy", "untimed");

  const insertBadge = db.prepare(
    "INSERT OR IGNORE INTO user_badges (id, user_id, badge_id) VALUES (?, ?, ?)"
  );
  insertBadge.run("b-1", "student-maya", "first-discovery");
  insertBadge.run("b-2", "student-maya", "anatomy-ace");
  insertBadge.run("b-3", "student-leo", "first-discovery");
  insertBadge.run("b-4", "student-leo", "globe-trotter");
}
