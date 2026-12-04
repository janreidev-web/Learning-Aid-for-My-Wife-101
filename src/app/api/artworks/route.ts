import { connection, NextResponse } from "next/server";
import { z } from "zod";
import { listArtworks, saveArtwork } from "@/db/repository";

const ArtworkBodySchema = z.object({
  userId: z.string().min(1),
  kind: z.enum(["animal_drawing", "air_canvas"]),
  title: z.string().min(1).max(80),
  recognizedLabel: z.string().optional(),
  confidence: z.number().min(0).max(1).optional(),
  imageDataUrl: z.string().startsWith("data:image/"),
});

export async function GET(request: Request) {
  await connection();
  const url = new URL(request.url);
  const userId = url.searchParams.get("userId") ?? undefined;
  return NextResponse.json({ artworks: listArtworks(userId) });
}

export async function POST(request: Request) {
  try {
    const parsed = ArtworkBodySchema.parse(await request.json());
    const id = saveArtwork(parsed);
    return NextResponse.json({ id, ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid artwork payload" },
      { status: 400 }
    );
  }
}
