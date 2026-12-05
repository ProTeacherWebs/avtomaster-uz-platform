import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { feedbackRequests } from "@/db/schema";
import { isAdminAuthenticated } from "@/lib/auth";

const patchFeedbackSchema = z.object({
  status: z.enum(["new", "in_progress", "done", "cancelled"]),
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
    return NextResponse.json({ error: "Неверный ID заявки." }, { status: 400 });
  }

  try {
    const body: unknown = await request.json();
    const parsed = patchFeedbackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Неверный статус." }, { status: 400 });
    }

    const db = getDb();
    const [updated] = await db
      .update(feedbackRequests)
      .set({ status: parsed.data.status })
      .where(eq(feedbackRequests.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Заявка не найдена." }, { status: 404 });
    }

    return NextResponse.json({
      request: {
        ...updated,
        createdAt: updated.createdAt.toISOString(),
      },
    });
  } catch (err) {
    console.error("PATCH /api/admin/feedback/[id] failed:", err);
    return NextResponse.json(
      { error: "Не удалось обновить статус заявки." },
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
    return NextResponse.json({ error: "Неверный ID заявки." }, { status: 400 });
  }

  const db = getDb();
  await db.delete(feedbackRequests).where(eq(feedbackRequests.id, id));
  return NextResponse.json({ deletedId: id });
}
