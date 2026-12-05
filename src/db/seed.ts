import { config } from "dotenv";
config({ path: ".env.local" });
config();

import { getDb } from "./index";
import { siteContent, services, faqEntries } from "./schema";
import {
  DEFAULT_SITE_CONTENT,
  DEFAULT_SERVICES,
  DEFAULT_FAQ_ENTRIES,
} from "../lib/default-data";
import { count } from "drizzle-orm";

const CONTENT_LABELS: Record<string, string> = {
  brand_name: "Название автосервиса",
  hero_title: "Главный заголовок (Hero)",
  hero_subtitle: "Подзаголовок (Hero)",
  phone: "Телефон приёмки (+998)",
  address: "Адрес в Ташкенте",
  work_hours: "График работы",
  telegram_handle: "Telegram-бот",
  about_text: "Краткое описание мастерской",
};

async function seed() {
  const db = getDb();

  console.log("Seeding site_content...");
  for (const [key, value] of Object.entries(DEFAULT_SITE_CONTENT)) {
    await db
      .insert(siteContent)
      .values({
        key,
        value,
        label: CONTENT_LABELS[key] ?? key,
      })
      .onConflictDoNothing({ target: siteContent.key });
  }

  const [{ value: servicesCount }] = await db
    .select({ value: count() })
    .from(services);

  if (servicesCount === 0) {
    console.log("Seeding services...");
    await db.insert(services).values(
      DEFAULT_SERVICES.map((s) => ({
        category: s.category,
        name: s.name,
        description: s.description,
        priceUzs: s.priceUzs,
        durationMin: s.durationMin,
        isActive: s.isActive,
        sortOrder: s.sortOrder,
      }))
    );
  } else {
    console.log(`Services already seeded (${servicesCount} rows).`);
  }

  const [{ value: faqCount }] = await db
    .select({ value: count() })
    .from(faqEntries);

  if (faqCount === 0) {
    console.log("Seeding faq_entries...");
    await db.insert(faqEntries).values(
      DEFAULT_FAQ_ENTRIES.map((f) => ({
        question: f.question,
        answer: f.answer,
        keywords: f.keywords,
        source: f.source,
        isActive: true,
      }))
    );
  } else {
    console.log(`FAQ entries already seeded (${faqCount} rows).`);
  }

  console.log("Seed completed successfully.");
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
