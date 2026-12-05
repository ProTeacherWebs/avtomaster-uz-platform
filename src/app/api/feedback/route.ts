import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { feedbackRequests } from "@/db/schema";
import { isValidUzPhone } from "@/lib/format";
import { sendFeedbackToTelegram } from "@/lib/telegram";

const feedbackSchema = z.object({
  name: z.string().min(2).max(120),
  phone: z.string().refine((val) => isValidUzPhone(val), {
    message: "Телефон должен быть в формате +998 XX XXX XX XX",
  }),
  carModel: z.string().max(150).optional().default(""),
  serviceName: z.string().max(300).optional().default(""),
  message: z.string().max(2000).optional().default(""),
  source: z.enum(["web", "telegram_mini_app"]).optional().default("web"),
});

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();
    const parsed = feedbackSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message || "Проверьте поля формы.";
      return NextResponse.json({ error: firstIssue }, { status: 400 });
    }

    const db = getDb();
    const [created] = await db
      .insert(feedbackRequests)
      .values({
        name: parsed.data.name.trim(),
        phone: parsed.data.phone.trim(),
        carModel: parsed.data.carModel.trim(),
        serviceName: parsed.data.serviceName.trim(),
        message: parsed.data.message.trim(),
        source: parsed.data.source,
        status: "new",
        telegramSent: false,
      })
      .returning();

    const telegramSent = await sendFeedbackToTelegram({
      id: created.id,
      name: created.name,
      phone: created.phone,
      carModel: created.carModel,
      serviceName: created.serviceName,
      message: created.message,
      source: created.source,
    });

    if (telegramSent) {
      await db
        .update(feedbackRequests)
        .set({ telegramSent: true })
        .where(eq(feedbackRequests.id, created.id));
    }

    return NextResponse.json(
      {
        id: created.id,
        telegramSent,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/feedback failed:", err);
    return NextResponse.json(
      { error: "Не удалось сохранить заявку." },
      { status: 500 }
    );
  }
}
