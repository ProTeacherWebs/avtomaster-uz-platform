import { NextRequest, NextResponse } from "next/server";
import { asc } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { services } from "@/db/schema";
import { isAdminAuthenticated } from "@/lib/auth";

const createServiceSchema = z.object({
  category: z.string().min(2).max(80),
  name: z.string().min(2).max(200),
  description: z.string().min(2).max(500),
  priceUzs: z.number().int().min(0),
  durationMin: z.number().int().min(5).max(2000),
  isActive: z.boolean().optional().default(true),
  sortOrder: z.number().int().optional().default(0),
});

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Требуется авторизация." }, { status: 401 });
  }

  const db = getDb();
  const rows = await db
    .select()
    .from(services)
    .orderBy(asc(services.sortOrder), asc(services.id));
  return NextResponse.json({ services: rows });
}

export async function POST(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Требуется авторизация." }, { status: 401 });
  }

  try {
    const body: unknown = await request.json();
    const parsed = createServiceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Проверьте поля услуги (название, категория, цена в сум)." },
        { status: 400 }
      );
    }

    const db = getDb();
    const [created] = await db
      .insert(services)
      .values({
        category: parsed.data.category.trim(),
        name: parsed.data.name.trim(),
        description: parsed.data.description.trim(),
        priceUzs: parsed.data.priceUzs,
        durationMin: parsed.data.durationMin,
        isActive: parsed.data.isActive,
        sortOrder: parsed.data.sortOrder,
      })
      .returning();

    return NextResponse.json({ service: created }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/services failed:", err);
    return NextResponse.json(
      { error: "Не удалось добавить услугу." },
      { status: 500 }
    );
  }
}
