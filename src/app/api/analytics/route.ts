import { connection, NextResponse } from "next/server";
import { getTeacherAnalytics } from "@/db/repository";

export async function GET(request: Request) {
  await connection();
  const url = new URL(request.url);
  const gradeParam = url.searchParams.get("grade");
  const format = url.searchParams.get("format");
  const grade = gradeParam && gradeParam !== "all" ? Number(gradeParam) : undefined;

  const analytics = getTeacherAnalytics(grade && !Number.isNaN(grade) ? grade : undefined);

  if (format === "csv") {
    const header = "Student Name,Grade Level,Total XP,Completed Lessons,Average Score %,Quiz Attempts\n";
    const rows = analytics.students
      .map(
        (s) =>
          `"${s.name.replace(/"/g, '""')}",${s.gradeLevel},${s.xp},${s.completedCount},${s.avgScore},${s.attemptsCount}`
      )
      .join("\n");
    return new NextResponse(header + rows, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="likhalab-class-report.csv"',
      },
    });
  }

  return NextResponse.json(analytics);
}
