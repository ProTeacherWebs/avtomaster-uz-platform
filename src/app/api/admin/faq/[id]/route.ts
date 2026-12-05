import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { faqEntries } from "@/db/schema";
import { isAdminAuthenticated } from "@/lib/auth";

const patchFaqSchema = z.object({
  question: z.string().min(2).max(1000).optional(),
  answer: z.string().min(2).max(4000).optional(),
  keywords: z.string().max(500).optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Требуется авторизация." }, { status: 401 });
  }

  const { id: rawId } = await context.params;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Неверный ID записи." }, { status: 400 });
  }

  try {
    const body: unknown = await request.json();
    const parsed = patchFaqSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Неверные данные FAQ." }, { status: 400 });
    }

    const db = getDb();
    const [updated] = await db
      .update(faqEntries)
      .set({
        ...parsed.data,
        updatedAt: new Date(),
      })
      .where(eq(faqEntries.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Запись не найдена." }, { status: 404 });
    }

    return NextResponse.json({ entry: updated });
  } catch (err) {
    console.error("PATCH /api/admin/faq/[id] failed:", err);
    return NextResponse.json(
      { error: "Не удалось обновить запись." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Требуется авторизация." }, { status: 401 });
  }

  const { id: rawId } = await context.params;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Неверный ID записи." }, { status: 400 });
  }

  const db = getDb();
  await db.delete(faqEntries).where(eq(faqEntries.id, id));
  return NextResponse.json({ deletedId: id });
}
