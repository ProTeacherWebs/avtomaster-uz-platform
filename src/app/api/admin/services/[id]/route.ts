import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { services } from "@/db/schema";
import { isAdminAuthenticated } from "@/lib/auth";

const patchServiceSchema = z.object({
  category: z.string().min(2).max(80).optional(),
  name: z.string().min(2).max(200).optional(),
  description: z.string().min(2).max(500).optional(),
  priceUzs: z.number().int().min(0).optional(),
  durationMin: z.number().int().min(5).max(2000).optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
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
    return NextResponse.json({ error: "Неверный ID услуги." }, { status: 400 });
  }

  try {
    const body: unknown = await request.json();
    const parsed = patchServiceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Неверные данные услуги." }, { status: 400 });
    }

    const db = getDb();
    const [updated] = await db
      .update(services)
      .set(parsed.data)
      .where(eq(services.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Услуга не найдена." }, { status: 404 });
    }

    return NextResponse.json({ service: updated });
  } catch (err) {
    console.error("PATCH /api/admin/services/[id] failed:", err);
    return NextResponse.json(
      { error: "Не удалось обновить услугу." },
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
    return NextResponse.json({ error: "Неверный ID услуги." }, { status: 400 });
  }

  const db = getDb();
  await db.delete(services).where(eq(services.id, id));
  return NextResponse.json({ deletedId: id });
}
