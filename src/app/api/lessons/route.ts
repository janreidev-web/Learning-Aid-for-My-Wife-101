import { connection, NextResponse } from "next/server";
import { BUILTIN_LESSONS, DEPED_COMPETENCIES } from "@/content/deped-competencies";
import { QUIZ_BANK } from "@/content/quizzes";
import { CustomLessonPayloadSchema } from "@/content/schemas";
import { createCustomLesson, listCustomLessons } from "@/db/repository";

export async function GET(request: Request) {
  await connection();
  const url = new URL(request.url);
  const gradeParam = url.searchParams.get("grade");
  const grade = gradeParam ? Number(gradeParam) : undefined;

  const builtIn = grade
    ? BUILTIN_LESSONS.filter((l) => grade >= l.gradeRange[0] && grade <= l.gradeRange[1])
    : BUILTIN_LESSONS;
  const custom = listCustomLessons(grade && !Number.isNaN(grade) ? grade : undefined);
  const competencies = grade
    ? DEPED_COMPETENCIES.filter((c) => c.gradeLevel === grade)
    : DEPED_COMPETENCIES;

  return NextResponse.json({
    builtIn,
    custom,
    competencies,
    quizzes: QUIZ_BANK,
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const teacherId = typeof body.teacherId === "string" ? body.teacherId : "teacher-clara";
    const parsed = CustomLessonPayloadSchema.parse(body);
    const id = createCustomLesson(teacherId, parsed);
    return NextResponse.json({ id, ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid custom lesson" },
      { status: 400 }
    );
  }
}
