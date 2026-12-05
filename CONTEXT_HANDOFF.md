# CONTEXT_HANDOFF.md — Сводка состояния проекта AvtoMaster UZ

> Этот файл обновляется после каждого крупного этапа, чтобы при достижении ~200k токенов и выполнении `/compact` вся критическая информация о проекте оставалась под рукой.

## Текущий статус
- **Папка проекта:** `d:\Миша\Инд\autoservice-uz`
- **Текущий этап:** Этап 1 (Инициализация, локальные скиллы, документация, GitHub)
- **Локальные скиллы:** `.agents/skills/antislop-ui`, `.agents/skills/antislop-copywriting`, `.agents/skills/frontend-design`
- **Стек:** Next.js (App Router), TypeScript, Tailwind CSS v4, `motion`, `zod`

## Принятые архитектурные решения
- Цены в узбекских сумах (`UZS`, хранятся как `integer`), телефоны в формате `+998 XX XXX XX XX`.
- База данных: Neon PostgreSQL через `neon` CLI + Drizzle ORM.
- AI-ассистент: сначала поиск по `faq_entries` в Neon -> при отсутствии ответа запрос к Gemini 3.1 Flash Lite / Groq -> автосохранение Q&A в `faq_entries` и `chat_messages`. Поддержка редактирования и удаления сообщений.
- Обратная связь: сохраняется в Neon (`feedback_requests`) и дублируется в Telegram-бота (того же, что используется для Telegram Mini App `/tg`).
