import { randomUUID } from "node:crypto";
import { DEPED_COMPETENCIES } from "@/content/deped-competencies";
import type { CustomLessonPayload, GradeLevel, Language, ModuleId } from "@/content/schemas";
import { BADGE_DEFINITIONS, computeLevelFromXP, recommendDifficulty } from "@/engines/gamification/GamificationEngine";
import { getDb } from "./sqlite";

export interface UserRecord {
  id: string;
  name: string;
  role: "student" | "teacher" | "guest";
  grade_level: GradeLevel;
  preferred_language: Language;
  avatar_id: string;
}

export interface ProgressSummary {
  user: UserRecord;
  totalXp: number;
  level: ReturnType<typeof computeLevelFromXP>;
  badges: string[];
  recommendedDifficulty: "easy" | "standard" | "challenge";
  lessons: Array<{
    module_id: string;
    lesson_id: string;
    competency_code: string;
    xp_earned: number;
    score_pct: number;
    completed: number;
    time_spent_sec: number;
    updated_at: string;
  }>;
  recentAttempts: Array<{
    id: string;
    module_id: string;
    competency_code: string;
    score_pct: number;
    difficulty_level: string;
    mode: string;
    created_at: string;
  }>;
}

export function listUsers(): UserRecord[] {
  const db = getDb();
  return db
    .prepare("SELECT id, name, role, grade_level, preferred_language, avatar_id FROM users ORDER BY role, name")
    .all() as unknown as UserRecord[];
}

export function getUserById(id: string): UserRecord | null {
  const db = getDb();
  const row = db
    .prepare("SELECT id, name, role, grade_level, preferred_language, avatar_id FROM users WHERE id = ?")
    .get(id) as unknown as UserRecord | undefined;
  return row ?? null;
}

export function createOrUpdateUser(input: {
  id?: string;
  name: string;
  role: "student" | "teacher" | "guest";
  gradeLevel: GradeLevel;
  preferredLanguage: Language;
}): UserRecord {
  const db = getDb();
  const id = input.id ?? `user-${randomUUID().slice(0, 8)}`;
  const existing = getUserById(id);
  if (existing) {
    db.prepare(
      "UPDATE users SET name = ?, role = ?, grade_level = ?, preferred_language = ? WHERE id = ?"
    ).run(input.name, input.role, input.gradeLevel, input.preferredLanguage, id);
  } else {
    db.prepare(
      "INSERT INTO users (id, name, role, grade_level, preferred_language, avatar_id) VALUES (?, ?, ?, ?, ?, 'tala-star')"
    ).run(id, input.name, input.role, input.gradeLevel, input.preferredLanguage);
  }
  return getUserById(id)!;
}

export function getProgressSummary(userId: string): ProgressSummary | null {
  const user = getUserById(userId);
  if (!user) return null;

  const db = getDb();
  const lessons = db
    .prepare(
      "SELECT module_id, lesson_id, competency_code, xp_earned, score_pct, completed, time_spent_sec, updated_at FROM lesson_progress WHERE user_id = ? ORDER BY updated_at DESC"
    )
    .all(userId) as unknown as ProgressSummary["lessons"];

  const recentAttempts = db
    .prepare(
      "SELECT id, module_id, competency_code, score_pct, difficulty_level, mode, created_at FROM quiz_attempts WHERE user_id = ? ORDER BY created_at DESC LIMIT 12"
    )
    .all(userId) as unknown as ProgressSummary["recentAttempts"];

  const badgeRows = db
    .prepare("SELECT badge_id FROM user_badges WHERE user_id = ?")
    .all(userId) as unknown as Array<{ badge_id: string }>;

  const totalXp = lessons.reduce((acc, l) => acc + l.xp_earned, 0);
  const recentScores = recentAttempts.slice(0, 4).map((a) => a.score_pct);

  return {
    user,
    totalXp,
    level: computeLevelFromXP(totalXp),
    badges: badgeRows.map((b) => b.badge_id),
    recommendedDifficulty: recommendDifficulty(recentScores),
    lessons,
    recentAttempts,
  };
}

export function recordActivityProgress(input: {
  userId: string;
  moduleId: ModuleId;
  lessonId: string;
  competencyCode: string;
  xpDelta: number;
  scorePct?: number;
  completed?: boolean;
  timeSpentSec?: number;
}): { totalXp: number; newlyAwardedBadges: string[] } {
  const db = getDb();
  const existing = db
    .prepare(
      "SELECT id, xp_earned, score_pct, completed, time_spent_sec FROM lesson_progress WHERE user_id = ? AND module_id = ? AND lesson_id = ?"
    )
    .get(input.userId, input.moduleId, input.lessonId) as unknown as
    | {
        id: string;
        xp_earned: number;
        score_pct: number;
        completed: number;
        time_spent_sec: number;
      }
    | undefined;

  if (existing) {
    const nextXp = existing.xp_earned + Math.max(0, input.xpDelta);
    const nextScore = Math.max(existing.score_pct, input.scorePct ?? 0);
    const nextCompleted = existing.completed || input.completed ? 1 : 0;
    const nextTime = existing.time_spent_sec + (input.timeSpentSec ?? 0);
    db.prepare(
      "UPDATE lesson_progress SET xp_earned = ?, score_pct = ?, completed = ?, time_spent_sec = ?, updated_at = datetime('now') WHERE id = ?"
    ).run(nextXp, nextScore, nextCompleted, nextTime, existing.id);
  } else {
    db.prepare(
      "INSERT INTO lesson_progress (id, user_id, module_id, lesson_id, competency_code, xp_earned, score_pct, completed, time_spent_sec) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
    ).run(
      randomUUID(),
      input.userId,
      input.moduleId,
      input.lessonId,
      input.competencyCode,
      Math.max(0, input.xpDelta),
      input.scorePct ?? 0,
      input.completed ? 1 : 0,
      input.timeSpentSec ?? 30
    );
  }

  // Check & award badges automatically
  const sumRow = db
    .prepare("SELECT COALESCE(SUM(xp_earned), 0) as total FROM lesson_progress WHERE user_id = ?")
    .get(input.userId) as unknown as { total: number };
  const totalXp = sumRow.total;

  const existingBadges = new Set(
    (
      db
        .prepare("SELECT badge_id FROM user_badges WHERE user_id = ?")
        .all(input.userId) as unknown as Array<{ badge_id: string }>
    ).map((r) => r.badge_id)
  );

  const newlyAwardedBadges: string[] = [];
  const insertBadge = db.prepare(
    "INSERT OR IGNORE INTO user_badges (id, user_id, badge_id) VALUES (?, ?, ?)"
  );

  for (const badge of BADGE_DEFINITIONS) {
    if (existingBadges.has(badge.id)) continue;
    const xpOk = badge.xpThreshold !== undefined && totalXp >= badge.xpThreshold;
    const moduleOk = badge.moduleId === input.moduleId && (input.xpDelta >= 15 || input.completed);
    if (xpOk || moduleOk) {
      insertBadge.run(randomUUID(), input.userId, badge.id);
      newlyAwardedBadges.push(badge.id);
    }
  }

  return { totalXp, newlyAwardedBadges };
}

export function recordQuizAttempt(input: {
  userId: string;
  moduleId: ModuleId;
  lessonId: string;
  competencyCode: string;
  correctCount: number;
  totalCount: number;
  difficultyLevel: string;
  mode: "timed" | "untimed";
}) {
  const db = getDb();
  const scorePct =
    input.totalCount > 0 ? Math.round((input.correctCount / input.totalCount) * 100) : 0;

  db.prepare(
    "INSERT INTO quiz_attempts (id, user_id, module_id, lesson_id, competency_code, correct_count, total_count, score_pct, difficulty_level, mode) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
  ).run(
    randomUUID(),
    input.userId,
    input.moduleId,
    input.lessonId,
    input.competencyCode,
    input.correctCount,
    input.totalCount,
    scorePct,
    input.difficultyLevel,
    input.mode
  );

  const xpEarned = Math.max(15, input.correctCount * 20 + (scorePct >= 80 ? 20 : 0));
  const res = recordActivityProgress({
    userId: input.userId,
    moduleId: input.moduleId,
    lessonId: input.lessonId,
    competencyCode: input.competencyCode,
    xpDelta: xpEarned,
    scorePct,
    completed: scorePct >= 60,
    timeSpentSec: 90,
  });

  return { scorePct, xpEarned, ...res };
}

export function listCustomLessons(gradeFilter?: number) {
  const db = getDb();
  const rows = gradeFilter
    ? db
        .prepare("SELECT * FROM custom_lessons WHERE grade_level = ? ORDER BY created_at DESC")
        .all(gradeFilter)
    : db.prepare("SELECT * FROM custom_lessons ORDER BY created_at DESC").all();

  return (rows as Array<Record<string, unknown>>).map((r) => ({
    id: String(r.id),
    teacherId: String(r.teacher_id),
    moduleId: String(r.module_id),
    title: String(r.title),
    gradeLevel: Number(r.grade_level),
    competencyCode: String(r.competency_code),
    objectives: JSON.parse(String(r.objectives_json)) as string[],
    guideText: String(r.guide_text),
    quiz: JSON.parse(String(r.quiz_json)),
    createdAt: String(r.created_at),
  }));
}

export function createCustomLesson(teacherId: string, payload: CustomLessonPayload) {
  const db = getDb();
  const id = `custom-${randomUUID().slice(0, 8)}`;
  db.prepare(
    "INSERT INTO custom_lessons (id, teacher_id, module_id, title, grade_level, competency_code, objectives_json, guide_text, quiz_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
  ).run(
    id,
    teacherId,
    payload.moduleId,
    payload.title,
    payload.gradeLevel,
    payload.competencyCode,
    JSON.stringify(payload.objectives),
    payload.guideText,
    JSON.stringify(payload.quiz)
  );
  return id;
}

export function saveArtwork(input: {
  userId: string;
  kind: "animal_drawing" | "air_canvas";
  title: string;
  recognizedLabel?: string;
  confidence?: number;
  imageDataUrl: string;
}) {
  const db = getDb();
  const id = `art-${randomUUID().slice(0, 8)}`;
  db.prepare(
    "INSERT INTO saved_artworks (id, user_id, kind, title, recognized_label, confidence, image_data_url) VALUES (?, ?, ?, ?, ?, ?, ?)"
  ).run(
    id,
    input.userId,
    input.kind,
    input.title,
    input.recognizedLabel ?? null,
    input.confidence ?? null,
    input.imageDataUrl
  );
  return id;
}

export function listArtworks(userId?: string) {
  const db = getDb();
  const rows = userId
    ? db
        .prepare("SELECT * FROM saved_artworks WHERE user_id = ? ORDER BY created_at DESC LIMIT 20")
        .all(userId)
    : db.prepare("SELECT * FROM saved_artworks ORDER BY created_at DESC LIMIT 20").all();
  return rows;
}

export function getTeacherAnalytics(gradeFilter?: number) {
  const db = getDb();
  const students = (
    gradeFilter
      ? db
          .prepare("SELECT id, name, grade_level, preferred_language FROM users WHERE role != 'teacher' AND grade_level = ?")
          .all(gradeFilter)
      : db
          .prepare("SELECT id, name, grade_level, preferred_language FROM users WHERE role != 'teacher'")
          .all()
  ) as Array<{ id: string; name: string; grade_level: number; preferred_language: string }>;

  const studentIds = students.map((s) => s.id);
  const progressRows = db
    .prepare("SELECT * FROM lesson_progress")
    .all() as Array<{
    user_id: string;
    module_id: string;
    lesson_id: string;
    competency_code: string;
    xp_earned: number;
    score_pct: number;
    completed: number;
    time_spent_sec: number;
  }>;

  const attemptRows = db
    .prepare("SELECT * FROM quiz_attempts ORDER BY created_at DESC")
    .all() as Array<{
    id: string;
    user_id: string;
    module_id: string;
    competency_code: string;
    score_pct: number;
    correct_count: number;
    total_count: number;
    created_at: string;
  }>;

  const filteredProgress = progressRows.filter((p) => studentIds.includes(p.user_id));
  const filteredAttempts = attemptRows.filter((a) => studentIds.includes(a.user_id));

  // Competency mastery summary
  const competencyStats = DEPED_COMPETENCIES.filter((c) =>
    gradeFilter ? c.gradeLevel === gradeFilter : true
  ).map((comp) => {
    const compAttempts = filteredAttempts.filter((a) => a.competency_code === comp.code);
    const compProgress = filteredProgress.filter((p) => p.competency_code === comp.code);
    const scores = [
      ...compAttempts.map((a) => a.score_pct),
      ...compProgress.map((p) => p.score_pct),
    ].filter((s) => s > 0);
    const avgScore = scores.length
      ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
      : null;

    return {
      code: comp.code,
      moduleId: comp.moduleId,
      subject: comp.subject,
      gradeLevel: comp.gradeLevel,
      description: comp.description,
      attempts: compAttempts.length,
      avgScore,
      needsAttention: avgScore !== null && avgScore < 70,
    };
  });

  const studentSummaries = students.map((st) => {
    const sp = filteredProgress.filter((p) => p.user_id === st.id);
    const sa = filteredAttempts.filter((a) => a.user_id === st.id);
    const xp = sp.reduce((acc, p) => acc + p.xp_earned, 0);
    const completedCount = sp.filter((p) => p.completed === 1).length;
    const avgScore = sa.length
      ? Math.round(sa.reduce((acc, a) => acc + a.score_pct, 0) / sa.length)
      : sp.length
      ? Math.round(sp.reduce((acc, p) => acc + p.score_pct, 0) / sp.length)
      : 0;
    return {
      id: st.id,
      name: st.name,
      gradeLevel: st.grade_level,
      xp,
      completedCount,
      avgScore,
      attemptsCount: sa.length,
    };
  });

  return {
    students: studentSummaries,
    competencies: competencyStats,
    recentAttempts: filteredAttempts.slice(0, 15),
    topicsNeedingReview: competencyStats.filter((c) => c.needsAttention),
  };
}
