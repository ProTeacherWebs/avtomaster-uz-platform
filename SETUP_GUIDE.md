# Пошаговая инструкция по подключению внешних сервисов (AvtoMaster UZ)

## 1. Подключение AI-ассистента (Gemini 3.1 Flash Lite или Groq)

### Вариант А — Google Gemini 3.1 Flash Lite (рекомендуется)
1. Откройте [Google AI Studio](https://aistudio.google.com/apikey) и войдите в Google-аккаунт.
2. В левом меню нажмите **Get API key** -> **Create API key**.
3. Выберите проект Google Cloud (или создайте новый) и скопируйте сгенерированный ключ.
4. Откройте файл `.env.local` в папке `d:\Миша\Инд\autoservice-uz` и вставьте ключ:
   ```env
   AI_PROVIDER=gemini
   GEMINI_API_KEY=ваш_ключ_из_ai_studio
   GEMINI_MODEL=gemini-3.1-flash-lite-preview
   ```

### Вариант Б — Groq (быстрый альтернативный провайдер)
1. Откройте [Groq Console](https://console.groq.com/keys) и войдите в аккаунт.
2. Нажмите **Create API Key**, введите имя ключа (например, `avtomaster-uz`) и скопируйте ключ.
3. В `.env.local` укажите:
   ```env
   AI_PROVIDER=groq
   GROQ_API_KEY=gsk_ваш_ключ_groq
   GROQ_MODEL=llama-3.3-70b-versatile
   ```
   *(Если указать `AI_PROVIDER=auto` и заполнить оба ключа, сначала вызывается Gemini, а при сбое автоматически сработает Groq.)*

## 2. Создание Telegram-бота, подключение Mini App и уведомлений о заявках

1. Откройте Telegram и найдите официального бота **@BotFather**.
2. Отправьте команду `/newbot`:
   - Введите отображаемое имя бота (например, `AvtoMaster UZ Ташкент`).
   - Введите username бота, оканчивающийся на `bot` (например, `avtomaster_tashkent_bot`).
3. Скопируйте выданный токен (`1234567890:AAF...`) и запишите его в `.env.local`:
   ```env
   TELEGRAM_BOT_TOKEN=1234567890:AAF...
   ```
4. Узнайте ваш `TELEGRAM_ADMIN_CHAT_ID` (куда бот будет присылать заявки с сайта и Mini App):
   - Откройте созданного бота и нажмите **Start** (`/start`).
   - Откройте в браузере ссылку (подставьте свой токен):
     `https://api.telegram.org/bot<ВАШ_ТОКЕН>/getUpdates`
   - Найдите в JSON поле `"chat": { "id": 123456789 }` и скопируйте это число в `.env.local`:
     ```env
     TELEGRAM_ADMIN_CHAT_ID=123456789
     ```
5. Подключите Telegram Mini App после деплоя сайта на HTTPS-домен (например, Vercel):
   - Укажите ваш HTTPS-домен в `.env.local` (и в переменных среды хостинга):
     ```env
     NEXT_PUBLIC_APP_URL=https://ваш-домен.vercel.app
     ```
   - В **@BotFather** отправьте команду `/mybots` -> выберите вашего бота -> **Bot Settings** -> **Menu Button** -> **Configure menu button**.
   - Вставьте URL: `https://ваш-домен.vercel.app/tg` и название кнопки `Открыть сервис`.
   - Установите вебхук бота, открыв в браузере:
     `https://api.telegram.org/bot<ВАШ_ТОКЕН>/setWebhook?url=https://ваш-домен.vercel.app/api/telegram/webhook`
   - Теперь по команде `/start` бот покажет кнопку запуска Mini App, а все заявки с сайта `/` и из Mini App `/tg` будут сохраняться в `/admin` и мгновенно приходить вам в Telegram.
