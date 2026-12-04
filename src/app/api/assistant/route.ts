import { NextResponse } from "next/server";
import { z } from "zod";
import { ModuleIdSchema } from "@/content/schemas";
import { generateGroundedReply } from "@/engines/ai/LearningAssistant";

const QuerySchema = z.object({
  query: z.string().min(1).max(400),
  moduleId: ModuleIdSchema,
  gradeLevel: z.number().int().min(1).max(6).default(3),
  language: z.enum(["en", "fil"]).default("en"),
  activeTopic: z.string().optional(),
  lastQuestionPrompt: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    const body = QuerySchema.parse(await request.json());
    const grounded = generateGroundedReply(body.query, {
      moduleId: body.moduleId,
      gradeLevel: body.gradeLevel,
      language: body.language,
      activeTopic: body.activeTopic,
      lastQuestionPrompt: body.lastQuestionPrompt,
    });

    // Optional live LLM enhancement if OPENAI_API_KEY is configured, strictly grounded in curriculum context
    const apiKey = process.env.OPENAI_API_KEY;
    if (apiKey && !body.query.toLowerCase().includes("practice")) {
      try {
        const res = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            max_tokens: 180,
            temperature: 0.4,
            messages: [
              {
                role: "system",
                content: `You are Tala the Tarsier, an encouraging elementary Grade ${body.gradeLevel} tutor in language=${body.language}. Stay strictly grounded in this curriculum fact: "${grounded.message}". Never reveal quiz answers outright—give helpful hints.`,
              },
              { role: "user", content: body.query },
            ],
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            choices?: Array<{ message?: { content?: string } }>;
          };
          const text = data.choices?.[0]?.message?.content?.trim();
          if (text) {
            return NextResponse.json({ ...grounded, message: text, mode: "llm-grounded" });
          }
        }
      } catch {
        // Silently fall back to deterministic curriculum engine
      }
    }

    return NextResponse.json({ ...grounded, mode: "curriculum-grounded" });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid assistant query" },
      { status: 400 }
    );
  }
}
