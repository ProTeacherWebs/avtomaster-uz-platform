import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { faqEntries } from "@/db/schema";
import { getPublicSiteData } from "./site-data";
import { formatUzs } from "./format";

const STOP_WORDS = new Set([
  "как",
  "что",
  "где",
  "когда",
  "сколько",
  "стоит",
  "есть",
  "ли",
  "вы",
  "у",
  "вас",
  "на",
  "в",
  "по",
  "для",
  "или",
  "и",
  "а",
  "но",
  "это",
  "можно",
  "нужно",
  "подскажите",
  "пожалуйста",
  "здравствуйте",
  "привет",
]);

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[^a-zа-я0-9\s]/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(text: string): string[] {
  return normalizeText(text)
    .split(" ")
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
}

export async function findFaqMatch(userQuestion: string): Promise<{
  id: number;
  answer: string;
} | null> {
  const db = getDb();
  const activeFaqs = await db
    .select()
    .from(faqEntries)
    .where(eq(faqEntries.isActive, true));

  const normQuery = normalizeText(userQuestion);
  const queryTokens = tokenize(userQuestion);

  let bestMatch: { id: number; answer: string; score: number } | null = null;

  for (const entry of activeFaqs) {
    const normQuestion = normalizeText(entry.question);

    // 1. Exact or strong substring match
    if (normQuery === normQuestion) {
      return { id: entry.id, answer: entry.answer };
    }
    if (
      normQuery.length >= 10 &&
      (normQuestion.includes(normQuery) || normQuery.includes(normQuestion))
    ) {
      const score = 0.95;
      if (!bestMatch || score > bestMatch.score) {
        bestMatch = { id: entry.id, answer: entry.answer, score };
      }
      continue;
    }

    // 2. Keyword match
    const keywords = entry.keywords
      .split(",")
      .map((k) => normalizeText(k))
      .filter((k) => k.length >= 3);

    let keywordHits = 0;
    for (const kw of keywords) {
      if (normQuery.includes(kw)) {
        keywordHits += 1;
      }
    }

    // 3. Token overlap with question
    const entryTokens = new Set(tokenize(`${entry.question} ${entry.keywords}`));
    let tokenOverlap = 0;
    for (const qt of queryTokens) {
      for (const et of entryTokens) {
        if (et === qt || (qt.length >= 4 && et.startsWith(qt.slice(0, 4)))) {
          tokenOverlap += 1;
          break;
        }
      }
    }

    const tokenRatio =
      queryTokens.length > 0 ? tokenOverlap / queryTokens.length : 0;
    const score =
      Math.min(1, keywordHits * 0.45) * 0.55 + Math.min(1, tokenRatio) * 0.45;

    if (score >= 0.42 && (!bestMatch || score > bestMatch.score)) {
      bestMatch = { id: entry.id, answer: entry.answer, score };
    }
  }

  return bestMatch ? { id: bestMatch.id, answer: bestMatch.answer } : null;
}

async function callGemini(systemPrompt: string, userQuestion: string): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.1-flash-lite-preview";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: systemPrompt }],
      },
      contents: [
        {
          role: "user",
          parts: [{ text: userQuestion }],
        },
      ],
      generationConfig: {
        temperature: 0.35,
        maxOutputTokens: 350,
      },
    }),
  });

  if (!res.ok) {
    console.error("Gemini API error:", res.status, await res.text());
    return null;
  }

  const data = (await res.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  return text || null;
}

async function callGroq(systemPrompt: string, userQuestion: string): Promise<string | null> {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) return null;

  const model = process.env.GROQ_MODEL?.trim() || "llama-3.3-70b-versatile";
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.35,
      max_tokens: 350,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userQuestion },
      ],
    }),
  });

  if (!res.ok) {
    console.error("Groq API error:", res.status, await res.text());
    return null;
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  return data.choices?.[0]?.message?.content?.trim() || null;
}

export async function generateAndStoreAiAnswer(userQuestion: string): Promise<{
  answer: string;
  faqId: number;
}> {
  const { content, services } = await getPublicSiteData();

  const priceListText = services
    .map((s) => `- ${s.name} (${s.category}): ${formatUzs(s.priceUzs)}, ~${s.durationMin} мин`)
    .join("\n");

  const systemPrompt = [
    `Ты вежливый и конкретный мастер-консультант автосервиса "${content.brand_name}" в Ташкенте (Узбекистан).`,
    `Адрес: ${content.address}. График: ${content.work_hours}. Телефон: ${content.phone}.`,
    `Все цены указывай строго в узбекских сумах (UZS). Отвечай кратко (2–4 предложения), без лишней воды и без эмодзи.`,
    `Актуальный прайс-лист:\n${priceListText}`,
    `Если точной цены нет в прайсе, назови ориентир или предложи бесплатную консультацию мастера по телефону ${content.phone} или через форму записи на сайте.`,
  ].join("\n\n");

  const provider = (process.env.AI_PROVIDER || "auto").toLowerCase();
  let answer: string | null = null;

  if (provider === "groq") {
    answer = await callGroq(systemPrompt, userQuestion);
    if (!answer) answer = await callGemini(systemPrompt, userQuestion);
  } else {
    answer = await callGemini(systemPrompt, userQuestion);
    if (!answer) answer = await callGroq(systemPrompt, userQuestion);
  }

  if (!answer) {
    // Grounded fallback when API keys are not yet configured
    const matchingService = services.find((s) =>
      tokenize(userQuestion).some((t) => normalizeText(s.name).includes(t))
    );
    if (matchingService) {
      answer = `${matchingService.name} стоит ${formatUzs(
        matchingService.priceUzs
      )}, занимает около ${matchingService.durationMin} минут. Записаться можно через форму на сайте или по телефону ${content.phone}.`;
    } else {
      answer = `По вопросу «${userQuestion}» мастер-приёмщик ${content.brand_name} подскажет точную стоимость в сумах после короткого уточнения модели авто. Оставьте номер +998 в форме записи или позвоните: ${content.phone}.`;
    }
  }

  const keywords = tokenize(userQuestion).slice(0, 6).join(", ");
  const db = getDb();
  const [inserted] = await db
    .insert(faqEntries)
    .values({
      question: userQuestion.trim(),
      answer,
      keywords,
      source: "ai",
      isActive: true,
    })
    .returning({ id: faqEntries.id });

  return { answer, faqId: inserted.id };
}
