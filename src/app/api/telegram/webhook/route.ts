import { NextRequest, NextResponse } from "next/server";

interface TelegramUpdate {
  message?: {
    chat?: { id: number };
    text?: string;
    from?: { first_name?: string };
  };
}

export async function POST(request: NextRequest) {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) {
    return NextResponse.json(
      { ok: false, error: "TELEGRAM_BOT_TOKEN is not configured" },
      { status: 200 }
    );
  }

  try {
    const update = (await request.json()) as TelegramUpdate;
    const chatId = update.message?.chat?.id;
    const text = update.message?.text?.trim() || "";

    if (!chatId) {
      return NextResponse.json({ ok: true });
    }

    const appUrl = (
      process.env.NEXT_PUBLIC_APP_URL || "https://example.com"
    ).replace(/\/$/, "");
    const miniAppUrl = `${appUrl}/tg`;

    if (text.startsWith("/chatid")) {
      await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text: `Ваш chat_id для TELEGRAM_ADMIN_CHAT_ID: ${chatId}`,
        }),
      });
      return NextResponse.json({ ok: true });
    }

    if (text.startsWith("/start")) {
      const firstName = update.message?.from?.first_name || "водитель";
      await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text: `Здравствуйте, ${firstName}. Откройте мини-приложение AvtoMaster UZ, чтобы посмотреть прайс в сумах, записаться на сервис или задать вопрос AI-консультанту.`,
          reply_markup: {
            inline_keyboard: [
              [
                {
                  text: "Открыть AvtoMaster UZ",
                  web_app: { url: miniAppUrl },
                },
              ],
            ],
          },
        }),
      });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Telegram webhook error:", err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
