import { connection, NextResponse } from "next/server";
import { getDb } from "@/db/sqlite";

export async function GET() {
  await connection();
  const db = getDb();
  const row = db.prepare("SELECT COUNT(*) as users FROM users").get() as { users: number };
  return NextResponse.json({ ok: true, users: row.users });
}
