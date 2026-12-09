import { test, expect } from "@playwright/test";

test.describe("AvtoMaster UZ — 2.5D Parallax & Full-Stack E2E", () => {
  test("обложка 2.5D параллакса, раскрытие навигации и калькулятор ТО в сумах", async ({
    page,
  }) => {
    await page.goto("/");

    // На обложке (p = 0) крупный заголовок AVTOMASTER и телефон +998 98 750 00 05
    await expect(page.getByRole("heading", { level: 1, name: "AVTOMASTER" })).toBeVisible();
    await expect(page.getByText("+998 98 750 00 05").first()).toBeVisible();

    // Переходим к средней главе (p = 0.50) — появляется минимальный угловой заголовок
    await page.goto("/?p=0.50&screenshot=1");
    await expect(page.getByTestId("open-pricing-modal")).toBeVisible();
    await page.getByTestId("open-pricing-modal").click();

    const totalBefore = await page.getByTestId("calculator-total").textContent();
    expect(totalBefore).toContain("сум");

    // Переключаем категорию и добавляем услугу
    await page.getByRole("tab", { name: "Диагностика" }).click();
    await page.getByRole("button", { name: "Добавить" }).first().click();

    const totalAfter = await page.getByTestId("calculator-total").textContent();
    expect(totalAfter).not.toBe(totalBefore);
    expect(totalAfter).toContain("сум");
  });

  test("AI-ассистент: ответ из БД, новый вопрос с записью в БД, редактирование и удаление", async ({
    page,
  }) => {
    await page.goto("/");

    await page.getByTestId("ai-assistant-toggle").click();
    const panel = page.getByTestId("ai-assistant-panel");
    await expect(panel).toBeVisible();

    // 1. Вопрос из базы знаний админки
    const input = panel.getByLabel("Ваш вопрос автосервису");
    await input.fill("Сколько стоит замена масла в двигателе?");
    await panel.getByRole("button", { name: "Отправить" }).click();

    await expect(
      panel.locator('[data-testid="chat-message-assistant"][data-source="db"]').first()
    ).toBeVisible({
      timeout: 15_000,
    });
    await expect(
      panel.locator('[data-testid="chat-message-assistant"]').first().getByRole("button")
    ).toHaveCount(0);
    await expect(panel.getByText("180 000 сум").first()).toBeVisible();

    // 2. Уникальный новый вопрос -> ответ AI-консультанта + автосохранение в БД
    const stamp = Date.now().toString(36);
    const randA = Math.random().toString(36).slice(2, 8);
    const randB = Math.random().toString(36).slice(2, 8);
    const uniqueQuestion = `квантовый_${stamp} деталь_${randA} модель_${randB}?`;
    await input.fill(uniqueQuestion);
    await panel.getByRole("button", { name: "Отправить" }).click();

    await expect(
      panel.locator('[data-testid="chat-message-assistant"][data-source="ai"]').first()
    ).toBeVisible({
      timeout: 15_000,
    });

    // 3. Редактирование сообщения
    await panel.getByRole("button", { name: "Изменить" }).first().click();
    const editArea = panel.getByLabel("Редактировать текст сообщения");
    await editArea.fill("Отредактированный вопрос клиента");
    await panel.getByRole("button", { name: "Сохранить" }).click();

    await expect(panel.getByText("Отредактированный вопрос клиента")).toBeVisible();
    await expect(panel.getByText("(изменено)").first()).toBeVisible();

    // 4. Удаление сообщения
    const countBefore = await panel
      .locator('[data-testid^="chat-message-"]')
      .count();
    await panel.getByRole("button", { name: "Удалить" }).first().click();
    await expect(panel.locator('[data-testid^="chat-message-"]')).toHaveCount(
      countBefore - 1
    );
  });

  test("финал (p = 0.96), запись через модальное окно и проверка в админ-панели", async ({
    page,
  }) => {
    await page.goto("/?p=0.96&screenshot=1");
    await expect(
      page.getByRole("heading", { name: "Заезжайте на диагностику сегодня" })
    ).toBeVisible();

    await page.getByTestId("open-booking-modal").click();

    const testClientName = `Тест Параллакс ${Date.now().toString().slice(-4)}`;
    await page.getByLabel("Ваше имя").fill(testClientName);
    await page.getByLabel("Телефон (Узбекистан)").fill("987500005");
    await expect(page.getByLabel("Телефон (Узбекистан)")).toHaveValue(
      "+998 98 750 00 05"
    );
    await page.getByLabel("Марка и модель автомобиля").fill("Chevrolet Tracker");
    await page.getByLabel("Интересующая услуга").fill("3D развал-схождение");
    await page.getByRole("button", { name: "Отправить заявку" }).click();

    await expect(page.getByTestId("booking-success")).toBeVisible({
      timeout: 15_000,
    });

    // Авторизация в админ-панели и проверка заявки
    await page.goto("/admin");
    await page.getByLabel("Пароль администратора").fill("admin123");
    await page.getByRole("button", { name: "Войти в панель" }).click();

    await expect(page.getByText(testClientName)).toBeVisible({
      timeout: 15_000,
    });
  });

  test("Telegram Mini App (/tg) отображает прайс UZS, запись и AI-чат", async ({
    page,
  }) => {
    await page.goto("/tg");

    await expect(page.getByText("Прайс UZS")).toBeVisible();
    await expect(page.getByText("сум").first()).toBeVisible();

    await page.getByRole("button", { name: "Запись" }).click();
    await expect(page.getByText("Быстрая запись в автосервис")).toBeVisible();

    await page.getByRole("button", { name: "AI-чат" }).click();
    await expect(page.getByTestId("ai-assistant-panel")).toBeVisible();
  });
});
