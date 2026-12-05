import { NextRequest, NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { chatMessages } from "@/db/schema";
import { findFaqMatch, generateAndStoreAiAnswer } from "@/lib/ai-assistant";

const sendSchema = z.object({
  sessionId: z.string().min(2).max(120),
  message: z.string().min(1).max(2000),
});

export async function GET(request: NextRequest) {
  const sessionId = request.nextUrl.searchParams.get("sessionId")?.trim();
  if (!sessionId) {
    return NextResponse.json({ messages: [] });
  }

  try {
    const db = getDb();
    const rows = await db
      .select()
      .from(chatMessages)
      .where(eq(chatMessages.sessionId, sessionId))
      .orderBy(asc(chatMessages.createdAt), asc(chatMessages.id));

    return NextResponse.json({
      messages: rows.map((r) => ({
        id: r.id,
        sessionId: r.sessionId,
        role: r.role,
        content: r.content,
        source: r.source,
        faqId: r.faqId,
        isEdited: r.isEdited,
        createdAt: r.createdAt.toISOString(),
      })),
    });
  } catch (err) {
    console.error("GET /api/chat failed:", err);
    return NextResponse.json(
      { error: "Не удалось загрузить историю чата." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();
    const parsed = sendSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Введите корректный текст вопроса." },
        { status: 400 }
      );
    }

    const { sessionId, message } = parsed.data;
    const cleanText = message.trim();
    const db = getDb();

    const [userRow] = await db
      .insert(chatMessages)
      .values({
        sessionId,
        role: "user",
        content: cleanText,
        source: "user",
        isEdited: false,
      })
      .returning();

    // 1. Check Admin / Knowledge Base FAQ in Neon DB first
    const faqMatch = await findFaqMatch(cleanText);

    let answerText: string;
    let source: "db" | "ai";
    let faqId: number;

    if (faqMatch) {
      answerText = faqMatch.answer;
      source = "db";
      faqId = faqMatch.id;
    } else {
      // 2. Ask Gemini 3.1 Flash Lite / Groq and persist Q&A into Neon faq_entries
      const aiResult = await generateAndStoreAiAnswer(cleanText);
      answerText = aiResult.answer;
      source = "ai";
      faqId = aiResult.faqId;
    }

    const [assistantRow] = await db
      .insert(chatMessages)
      .values({
        sessionId,
        role: "assistant",
        content: answerText,
        source,
        faqId,
        isEdited: false,
      })
      .returning();

    return NextResponse.json({
      userMessage: {
        id: userRow.id,
        sessionId: userRow.sessionId,
        role: userRow.role,
        content: userRow.content,
        source: userRow.source,
        faqId: userRow.faqId,
        isEdited: userRow.isEdited,
        createdAt: userRow.createdAt.toISOString(),
      },
      assistantMessage: {
        id: assistantRow.id,
        sessionId: assistantRow.sessionId,
        role: assistantRow.role,
        content: assistantRow.content,
        source: assistantRow.source,
        faqId: assistantRow.faqId,
        isEdited: assistantRow.isEdited,
        createdAt: assistantRow.createdAt.toISOString(),
      },
    });
  } catch (err) {
    console.error("POST /api/chat failed:", err);
    return NextResponse.json(
      { error: "Ошибка обработки запроса AI-ассистентом." },
      { status: 500 }
    );
  }
}
