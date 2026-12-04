const { test, expect } = require("@playwright/test");
const { VacanciesPage } = require("../pages/VacanciesPage");
const {
  loginAsAdmin,
  createVacancyViaApi,
  deleteVacancyViaApi,
} = require("../helpers/apiHelper");

test.describe("CareerHub — Автоматизированное тестирование модуля вакансий", () => {
  /** @type {VacanciesPage} */
  let vacanciesPage;
  /** @type {string} */
  let adminToken;

  // Получаем токен админа один раз только для фоновой уборки
  test.beforeAll(async ({ request }) => {
    adminToken = await loginAsAdmin(request);
  });

  test.beforeEach(async ({ page }) => {
    vacanciesPage = new VacanciesPage(page);
  });

  // TC-AUTO-01 (Позитивный): Создание вакансии с валидными данными + автоудаление после теста
  test("TC-AUTO-01: успешное создание новой вакансии с валидными данными", async ({
    page,
    request,
  }) => {
    const uniqueTitle = `QA Automation ${Date.now()}`;
    const company = "CareerHub QA";
    const skills = "Playwright, JavaScript, SQL";
    let createdId = null;

    await vacanciesPage.openAndWaitForLoad();
    const initialCount = await vacanciesPage.getVacanciesCount();

    try {
      await vacanciesPage.fillVacancyForm({
        title: uniqueTitle,
        company,
        salaryFrom: "1500",
        salaryTo: "2500",
        skills,
      });

      // Отправляем форму и перехватываем ответ сервера, чтобы получить id созданной вакансии
      const [postResponse] = await Promise.all([
        page.waitForResponse(
          (res) =>
            res.url().includes("/vacancies") &&
            res.request().method() === "POST",
        ),
        vacanciesPage.submitForm(),
      ]);

      expect([200, 201]).toContain(postResponse.status());
      const body = await postResponse.json();
      createdId = body.id ?? body.vacancy?.id ?? body.data?.id;

      // Проверяем появление именно новой карточки и прирост списка на 1
      const createdCard = vacanciesPage.getVacancyCardByTitle(uniqueTitle);
      await expect(createdCard).toBeVisible();
      await expect(createdCard).toContainText(company);
      await expect(createdCard).toContainText(skills);
      expect(await vacanciesPage.getVacanciesCount()).toBe(initialCount + 1);
    } finally {
      // Teardown: удаляем тестовую запись, оставляя основную БД в исходном состоянии
      await deleteVacancyViaApi(request, createdId, adminToken);
    }
  });

  // TC-AUTO-02 (Негативный): Создание вакансии с пустыми обязательными полями
  test("TC-AUTO-02: блокировка создания вакансии при пустых обязательных полях", async () => {
    await vacanciesPage.openAndWaitForLoad();
    const initialCount = await vacanciesPage.getVacanciesCount();

    await vacanciesPage.fillVacancyForm({
      skills: "React, Node.js",
    });
    await vacanciesPage.submitForm();

    const validationMessage = await vacanciesPage.getTitleValidationMessage();
    expect(validationMessage.length).toBeGreaterThan(0);
    expect(await vacanciesPage.getVacanciesCount()).toBe(initialCount);
  });

  // TC-AUTO-03 (Негативный): Удаление собственной тестовой вакансии без прав администратора
  test("TC-AUTO-03: отказ в удалении вакансии без прав администратора и откат карточки", async ({
    page,
    request,
  }) => {
    const uniqueTitle = `Protected Vacancy ${Date.now()}`;

    // Arrange: создаём изолированную вакансию напрямую через API, не трогая реальные данные
    const { id: createdId } = await createVacancyViaApi(request, {
      title: uniqueTitle,
      companyName: "Security Test Corp",
      skillsRequired: "Node.js, PostgreSQL",
      salaryFrom: 1000,
      salaryTo: 2000,
    });

    try {
      // Открываем страницу как неавторизованный пользователь (без токена в localStorage)
      await vacanciesPage.openAndWaitForLoad();
      const targetCard = vacanciesPage.getVacancyCardByTitle(uniqueTitle);
      await expect(targetCard).toBeVisible();

      const initialCount = await vacanciesPage.getVacanciesCount();

      let dialogMessage = "";
      page.once("dialog", async (dialog) => {
        dialogMessage = dialog.message();
        await dialog.accept();
      });

      // Act: нажимаем «Удал.» именно на созданной тестовой карточке
      const [deleteResponse] = await Promise.all([
        page.waitForResponse(
          (res) =>
            res.url().includes(`/vacancies/${createdId}`) &&
            res.request().method() === "DELETE",
        ),
        vacanciesPage.clickDeleteVacancyByTitle(uniqueTitle),
      ]);

      // Assert: сервер отклонил удаление, карточка осталась (откатилась) в списке
      expect([401, 403]).toContain(deleteResponse.status());
      await expect(targetCard).toBeVisible();
      expect(await vacanciesPage.getVacanciesCount()).toBe(initialCount);

      if (dialogMessage) {
        expect(dialogMessage.length).toBeGreaterThan(0);
      }
    } finally {
      // Teardown: удаляем тестовую вакансию из БД через API с правами админа
      await deleteVacancyViaApi(request, createdId, adminToken);
    }
  });

  // TC-AUTO-04 (Негативный): Создание вакансии с отрицательной зарплатой (ловит BUG-02)
  test("TC-AUTO-04: запрет создания вакансии с отрицательной зарплатой", async ({
    page,
    request,
  }) => {
    const uniqueTitle = `Negative Salary ${Date.now()}`;
    let leakedId = null;

    await vacanciesPage.openAndWaitForLoad();

    try {
      const postPromise = page
        .waitForResponse(
          (res) =>
            res.url().includes("/vacancies") &&
            res.request().method() === "POST",
          { timeout: 3000 },
        )
        .catch(() => null);

      await vacanciesPage.fillVacancyForm({
        title: uniqueTitle,
        company: "Test Corp",
        salaryFrom: "-500",
      });
      await vacanciesPage.submitForm();

      const postResponse = await postPromise;
      if (postResponse && postResponse.ok()) {
        const body = await postResponse.json();
        leakedId = body.id ?? body.vacancy?.id ?? body.data?.id;
      }

      await expect(
        vacanciesPage.getVacancyCardByTitle(uniqueTitle),
      ).toHaveCount(0);
    } finally {
      // Убираем запись, если BUG-02 пропустил её в основную БД
      await deleteVacancyViaApi(request, leakedId, adminToken);
    }
  });
});
