import { NextRequest, NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { faqEntries } from "@/db/schema";
import { isAdminAuthenticated } from "@/lib/auth";

const createFaqSchema = z.object({
  question: z.string().min(2).max(1000),
  answer: z.string().min(2).max(4000),
  keywords: z.string().max(500).optional().default(""),
  isActive: z.boolean().optional().default(true),
});

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Требуется авторизация." }, { status: 401 });
  }

  const db = getDb();
  const rows = await db
    .select()
    .from(faqEntries)
    .orderBy(desc(faqEntries.updatedAt), desc(faqEntries.id));
  return NextResponse.json({ entries: rows });
}

export async function POST(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Требуется авторизация." }, { status: 401 });
  }

  try {
    const body: unknown = await request.json();
    const parsed = createFaqSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Заполните вопрос и ответ для базы знаний." },
        { status: 400 }
      );
    }

    const db = getDb();
    const [created] = await db
      .insert(faqEntries)
      .values({
        question: parsed.data.question.trim(),
        answer: parsed.data.answer.trim(),
        keywords: parsed.data.keywords.trim(),
        source: "admin",
        isActive: parsed.data.isActive,
      })
      .returning();

    return NextResponse.json({ entry: created }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/faq failed:", err);
    return NextResponse.json(
      { error: "Не удалось добавить запись в базу знаний." },
      { status: 500 }
    );
  }
}
