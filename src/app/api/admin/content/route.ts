import { NextRequest, NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { siteContent } from "@/db/schema";
import { isAdminAuthenticated } from "@/lib/auth";

const updateSchema = z.object({
  items: z.array(
    z.object({
      key: z.string().min(1),
      value: z.string(),
    })
  ),
});

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Требуется авторизация." }, { status: 401 });
  }

  const db = getDb();
  const rows = await db
    .select()
    .from(siteContent)
    .orderBy(asc(siteContent.key));
  return NextResponse.json({ items: rows });
}

export async function PUT(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Требуется авторизация." }, { status: 401 });
  }

  try {
    const body: unknown = await request.json();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Неверный формат данных." }, { status: 400 });
    }

    const db = getDb();
    for (const item of parsed.data.items) {
      await db
        .update(siteContent)
        .set({ value: item.value.trim(), updatedAt: new Date() })
        .where(eq(siteContent.key, item.key));
    }

    const rows = await db
      .select()
      .from(siteContent)
      .orderBy(asc(siteContent.key));
    return NextResponse.json({ items: rows });
  } catch (err) {
    console.error("PUT /api/admin/content failed:", err);
    return NextResponse.json(
      { error: "Не удалось сохранить контент." },
      { status: 500 }
    );
  }
}
