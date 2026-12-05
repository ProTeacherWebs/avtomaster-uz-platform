export interface TelegramFeedbackPayload {
  id: number;
  name: string;
  phone: string;
  carModel: string;
  serviceName: string;
  message: string;
  source: string;
}

export async function sendFeedbackToTelegram(
  payload: TelegramFeedbackPayload
): Promise<boolean> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_ADMIN_CHAT_ID?.trim();

  if (!token || !chatId) {
    return false;
  }

  const lines = [
    `Новая заявка #${payload.id} (${
      payload.source === "telegram_mini_app" ? "Telegram Mini App" : "Сайт"
    })`,
    `Имя: ${payload.name}`,
    `Телефон: ${payload.phone}`,
    payload.carModel ? `Авто: ${payload.carModel}` : null,
    payload.serviceName ? `Услуга: ${payload.serviceName}` : null,
    payload.message ? `Комментарий: ${payload.message}` : null,
  ].filter(Boolean);

  try {
    const res = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text: lines.join("\n"),
        }),
      }
    );

    if (!res.ok) {
      console.error("Telegram sendMessage failed:", res.status, await res.text());
      return false;
    }
    return true;
  } catch (err) {
    console.error("Telegram sendMessage error:", err);
    return false;
  }
}
