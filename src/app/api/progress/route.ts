import { connection, NextResponse } from "next/server";
import { z } from "zod";
import { ModuleIdSchema } from "@/content/schemas";
import {
  getProgressSummary,
  recordActivityProgress,
  recordQuizAttempt,
} from "@/db/repository";

const ActivityBodySchema = z.object({
  type: z.literal("activity"),
  userId: z.string().min(1),
  moduleId: ModuleIdSchema,
  lessonId: z.string().min(1),
  competencyCode: z.string().min(1),
  xpDelta: z.number().int().min(0).max(500),
  scorePct: z.number().int().min(0).max(100).optional(),
  completed: z.boolean().optional(),
  timeSpentSec: z.number().int().min(0).max(3600).optional(),
});

const QuizBodySchema = z.object({
  type: z.literal("quiz"),
  userId: z.string().min(1),
  moduleId: ModuleIdSchema,
  lessonId: z.string().min(1),
  competencyCode: z.string().min(1),
  correctCount: z.number().int().min(0),
  totalCount: z.number().int().min(1),
  difficultyLevel: z.string().default("standard"),
  mode: z.enum(["timed", "untimed"]).default("untimed"),
});

export async function GET(request: Request) {
  await connection();
  const url = new URL(request.url);
  const userId = url.searchParams.get("userId") || "student-maya";
  const summary = getProgressSummary(userId);
  if (!summary) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }
  return NextResponse.json(summary);
}

export async function POST(request: Request) {
  try {
    const raw = await request.json();
    if (raw?.type === "quiz") {
      const parsed = QuizBodySchema.parse(raw);
      const res = recordQuizAttempt(parsed);
      return NextResponse.json(res);
    }
    const parsed = ActivityBodySchema.parse(raw);
    const res = recordActivityProgress(parsed);
    return NextResponse.json(res);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save progress" },
      { status: 400 }
    );
  }
}
