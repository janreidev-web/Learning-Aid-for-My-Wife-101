import { connection, NextResponse } from "next/server";
import { z } from "zod";
import { createOrUpdateUser, getUserById, listUsers } from "@/db/repository";

const AuthBodySchema = z.object({
  id: z.string().optional(),
  name: z.string().min(2).max(60),
  role: z.enum(["student", "teacher", "guest"]),
  gradeLevel: z.number().int().min(1).max(6).default(3),
  preferredLanguage: z.enum(["en", "fil"]).default("en"),
});

export async function GET(request: Request) {
  await connection();
  const url = new URL(request.url);
  const userId = url.searchParams.get("userId");
  if (userId) {
    const user = getUserById(userId);
    return NextResponse.json({ user });
  }
  return NextResponse.json({ users: listUsers() });
}

export async function POST(request: Request) {
  try {
    const body = AuthBodySchema.parse(await request.json());
    const user = createOrUpdateUser(body);
    return NextResponse.json({ user });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid user payload" },
      { status: 400 }
    );
  }
}
