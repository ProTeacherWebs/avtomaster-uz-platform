import { test, expect } from "@playwright/test";

test.describe("AvtoMaster UZ — E2E", () => {
  test("главная страница показывает цены в сум, телефон +998 и живой калькулятор", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText("+998 98 750 00 05").first()).toBeVisible();

    const totalBefore = await page.getByTestId("calculator-total").textContent();
    expect(totalBefore).toContain("сум");

    // Переключаем категорию и добавляем услугу
    await page.getByRole("tab", { name: "Диагностика" }).click();
    const addButtons = page.getByRole("button", { name: "Добавить" });
    await addButtons.first().click();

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

    await expect(panel.getByText("База сервиса").first()).toBeVisible({
      timeout: 15_000,
    });
    await expect(panel.getByText("180 000 сум").first()).toBeVisible();

    // 2. Уникальный новый вопрос -> ответ AI-консультанта + автосохранение в БД
    const uniqueQuestion = `Сколько стоит замена сальника редуктора тест ${Date.now()}?`;
    await input.fill(uniqueQuestion);
    await panel.getByRole("button", { name: "Отправить" }).click();

    await expect(panel.getByText("AI-консультант").first()).toBeVisible({
      timeout: 15_000,
    });

    // 3. Редактирование сообщения
    const editButtons = panel.getByRole("button", { name: "Изменить" });
    await editButtons.first().click();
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

  test("форма обратной связи и отображение заявки в админ-панели", async ({
    page,
  }) => {
    await page.goto("/");

    const testClientName = `Тест Клиент ${Date.now().toString().slice(-4)}`;
    await page.getByLabel("Ваше имя").fill(testClientName);
    await page.getByLabel("Телефон (Узбекистан)").fill("901234567");
    await expect(page.getByLabel("Телефон (Узбекистан)")).toHaveValue(
      "+998 90 123 45 67"
    );
    await page.getByLabel("Марка и модель автомобиля").fill("Chevrolet Cobalt");
    await page.getByLabel("Интересующая услуга").fill("Замена масла");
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

    // Проверка вкладки База знаний (FAQ)
    await page.getByRole("button", { name: /База знаний/ }).click();
    await expect(
      page.getByText("Сколько стоит замена масла в двигателе?")
    ).toBeVisible();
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
