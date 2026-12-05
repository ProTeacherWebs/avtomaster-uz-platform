# SPEC — Техническая спецификация AvtoMaster UZ

## 1. Стек технологий
- **Frontend & Backend:** Next.js 16 (App Router), React 19, TypeScript 5
- **Стилизация:** Tailwind CSS v4, кастомные CSS-токены из `DESIGN.md`
- **Анимации:** `motion` (`motion/react`) с `MotionConfig reducedMotion="user"`
- **Валидация:** `zod`
- **База данных:** Neon Serverless PostgreSQL (создание и управление через `neon` CLI)
- **ORM:** Drizzle ORM (`drizzle-orm`, `drizzle-kit`, `@neondatabase/serverless`)
- **AI-провайдеры:**
  - Основной: Google Gemini API (`gemini-3.1-flash-lite-preview` / настраиваемая модель через `GEMINI_MODEL`, `GEMINI_API_KEY`)
  - Резервный / альтернативный: Groq API (`llama-3.3-70b-versatile` или `llama-3.1-8b-instant` через `GROQ_API_KEY`, выбор через `AI_PROVIDER=gemini|groq|auto`)
- **Telegram:** Telegram Bot API (`TELEGRAM_BOT_TOKEN`, `TELEGRAM_ADMIN_CHAT_ID`) + Telegram WebApp SDK (`https://telegram.org/js/telegram-web-app.js`)
- **Тестирование:** Playwright (`@playwright/test`)

## 2. Схема базы данных (Neon PostgreSQL)

### `site_content`
| Поле | Тип | Описание |
|---|---|---|
| `key` | `text` PK | Ключ блока (`hero_title`, `hero_subtitle`, `phone`, `address`, `work_hours`, `telegram_handle`, `about_text`) |
| `value` | `text` NOT NULL | Текстовое значение |
| `label` | `text` NOT NULL | Читаемое название для админки |
| `updated_at` | `timestamp` | Дата обновления |

### `services`
| Поле | Тип | Описание |
|---|---|---|
| `id` | `serial` PK | Идентификатор |
| `category` | `text` NOT NULL | Категория (`ТО и масла`, `Ходовая`, `Диагностика`, `Двигатель`, `Тормоза`) |
| `name` | `text` NOT NULL | Название услуги |
| `description` | `text` NOT NULL | Краткое описание |
| `price_uzs` | `integer` NOT NULL | Цена в узбекских сумах (целое число, напр. `350000`) |
| `duration_min` | `integer` NOT NULL | Длительность в минутах |
| `is_active` | `boolean` DEFAULT true | Отображать на сайте |
| `sort_order` | `integer` DEFAULT 0 | Порядок сортировки |

### `faq_entries` (База знаний AI-ассистента)
| Поле | Тип | Описание |
|---|---|---|
| `id` | `serial` PK | Идентификатор |
| `question` | `text` NOT NULL | Вопрос пользователя |
| `answer` | `text` NOT NULL | Ответ (из админки или сгенерированный AI) |
| `keywords` | `text` DEFAULT '' | Ключевые слова для быстрого поиска |
| `source` | `text` NOT NULL | `admin` или `ai` |
| `is_active` | `boolean` DEFAULT true | Использовать при поиске |
| `created_at` | `timestamp` | Дата создания |
| `updated_at` | `timestamp` | Дата обновления |

### `chat_messages`
| Поле | Тип | Описание |
|---|---|---|
| `id` | `serial` PK | Идентификатор |
| `session_id` | `text` NOT NULL | Идентификатор сессии браузера/пользователя |
| `role` | `text` NOT NULL | `user` или `assistant` |
| `content` | `text` NOT NULL | Текст сообщения |
| `source` | `text` DEFAULT 'user' | `user`, `db`, `ai` |
| `faq_id` | `integer` NULL | Ссылка на запись в `faq_entries` |
| `is_edited` | `boolean` DEFAULT false | Флаг редактирования |
| `created_at` | `timestamp` | Дата создания |
| `updated_at` | `timestamp` | Дата изменения |

### `feedback_requests`
| Поле | Тип | Описание |
|---|---|---|
| `id` | `serial` PK | Идентификатор |
| `name` | `text` NOT NULL | Имя клиента |
| `phone` | `text` NOT NULL | Телефон в формате `+998 XX XXX XX XX` |
| `car_model` | `text` DEFAULT '' | Марка и модель авто |
| `service_name` | `text` DEFAULT '' | Выбранная услуга |
| `message` | `text` DEFAULT '' | Комментарий |
| `source` | `text` DEFAULT 'web' | `web` или `telegram_mini_app` |
| `status` | `text` DEFAULT 'new' | `new`, `in_progress`, `done`, `cancelled` |
| `telegram_sent` | `boolean` DEFAULT false | Отправлено ли уведомление в Telegram |
| `created_at` | `timestamp` | Дата заявки |

## 3. Логика AI-ассистента (`/api/chat`)
1. Приходит `POST /api/chat` с `{ sessionId, message }`.
2. Сообщение пользователя сохраняется в `chat_messages`.
3. Выполняется нормализованный поиск по `faq_entries` (`is_active = true`):
   - Точное/подстрочное совпадение и оценка пересечения значимых токенов вопроса с `question` и `keywords`.
   - Если порог совпадения пройден -> возвращается `faq.answer` с `source: 'db'`.
4. Если совпадения нет:
   - Формируется системный промпт с актуальным прайсом из `services` (в сумах) и контактами из `site_content`.
   - Вызывается Gemini (`gemini-3.1-flash-lite-preview`) или Groq (`llama-3.3-70b-versatile`) в зависимости от доступных API-ключей.
   - Полученный ответ **автоматически записывается в `faq_entries`** (`source: 'ai'`) и в `chat_messages` (`source: 'ai'`).
5. Редактирование и удаление:
   - `PATCH /api/chat/[id]` — обновляет `content`, ставит `is_edited = true`.
   - `DELETE /api/chat/[id]` — удаляет сообщение из `chat_messages`.

## 4. API Endpoints
- `GET /api/site` — публичные данные сайта (`content` + активные `services`)
- `GET /api/chat?sessionId=...` — история сообщений сессии
- `POST /api/chat` — отправка вопроса AI-ассистенту
- `PATCH /api/chat/[id]` — редактирование сообщения
- `DELETE /api/chat/[id]` — удаление сообщения
- `POST /api/feedback` — создание заявки + отправка в Telegram-бота
- `POST /api/admin/login` / `POST /api/admin/logout` / `GET /api/admin/me` — авторизация админа
- `GET/PUT /api/admin/content` — управление текстами сайта
- `GET/POST /api/admin/services`, `PATCH/DELETE /api/admin/services/[id]` — управление услугами
- `GET/POST /api/admin/faq`, `PATCH/DELETE /api/admin/faq/[id]` — управление базой знаний AI
- `GET /api/admin/messages` — просмотр всех сообщений чата (редактирование/удаление через `/api/chat/[id]`)
- `GET /api/admin/feedback`, `PATCH/DELETE /api/admin/feedback/[id]` — управление заявками
- `POST /api/telegram/webhook` — опциональный вебхук бота (отвечает кнопкой WebApp на `/start`)

## 5. Переменные окружения (`.env.local`)
- `DATABASE_URL` — строка подключения Neon PostgreSQL
- `ADMIN_PASSWORD` — пароль входа в `/admin` (по умолчанию `admin123` для локальной разработки)
- `ADMIN_SESSION_SECRET` — секрет подписи cookie-сессии
- `AI_PROVIDER` — `auto` | `gemini` | `groq`
- `GEMINI_API_KEY` — ключ Google AI Studio
- `GEMINI_MODEL` — `gemini-3.1-flash-lite-preview`
- `GROQ_API_KEY` — ключ Groq Cloud
- `GROQ_MODEL` — `llama-3.3-70b-versatile`
- `TELEGRAM_BOT_TOKEN` — токен бота от @BotFather
- `TELEGRAM_ADMIN_CHAT_ID` — chat_id администратора/группы для заявок
- `NEXT_PUBLIC_APP_URL` — публичный HTTPS URL (для Telegram Mini App)
