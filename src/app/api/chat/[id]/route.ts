import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { chatMessages } from "@/db/schema";

const patchSchema = z.object({
  content: z.string().min(1).max(4000),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id: rawId } = await context.params;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Неверный ID сообщения." }, { status: 400 });
  }

  try {
    const body: unknown = await request.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Текст сообщения не может быть пустым." },
        { status: 400 }
      );
    }

    const db = getDb();
    const [updated] = await db
      .update(chatMessages)
      .set({
        content: parsed.data.content.trim(),
        isEdited: true,
        updatedAt: new Date(),
      })
      .where(eq(chatMessages.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Сообщение не найдено." }, { status: 404 });
    }

    return NextResponse.json({
      message: {
        id: updated.id,
        sessionId: updated.sessionId,
        role: updated.role,
        content: updated.content,
        source: updated.source,
        faqId: updated.faqId,
        isEdited: updated.isEdited,
        createdAt: updated.createdAt.toISOString(),
      },
    });
  } catch (err) {
    console.error("PATCH /api/chat/[id] failed:", err);
    return NextResponse.json(
      { error: "Не удалось обновить сообщение." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id: rawId } = await context.params;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Неверный ID сообщения." }, { status: 400 });
  }

  try {
    const db = getDb();
    const deleted = await db
      .delete(chatMessages)
      .where(eq(chatMessages.id, id))
      .returning({ id: chatMessages.id });

    if (deleted.length === 0) {
      return NextResponse.json({ error: "Сообщение не найдено." }, { status: 404 });
    }

    return NextResponse.json({ deletedId: id });
  } catch (err) {
    console.error("DELETE /api/chat/[id] failed:", err);
    return NextResponse.json(
      { error: "Не удалось удалить сообщение." },
      { status: 500 }
    );
  }
}
