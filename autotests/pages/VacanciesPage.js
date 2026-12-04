const { BasePage } = require("./BasePage");

class VacanciesPage extends BasePage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    super(page);

    // Состояния загрузки и ошибок
    this.spinner = page.locator(".spinner-border");
    this.errorAlert = page.locator(".alert-danger");
    this.heading = page.getByRole("heading", { name: "Список вакансий" });

    // Поля формы добавления/редактирования вакансии
    this.titleInput = page.getByPlaceholder("Название");
    this.companyInput = page.getByPlaceholder("Компания");
    this.salaryFromInput = page.getByPlaceholder("ЗП от (б.р.)");
    this.salaryToInput = page.getByPlaceholder("ЗП до (б.р.)");
    this.skillsInput = page.getByPlaceholder(/^Требуемые навыки/);
    this.submitButton = page.locator('form button[type="submit"]');

    // Поиск, сортировка, список карточек
    this.searchInput = page.getByPlaceholder("🔍 Поиск...");
    this.sortSelect = page.locator("select.form-select");
    this.vacancyItems = page.locator("ul.list-group > li.list-group-item");
  }

  /** Открыть главную страницу, дождаться загрузки списка (с учётом спиннера и debounce) */
  async openAndWaitForLoad() {
    await this.open("/");
    await this.page.waitForLoadState("networkidle");
    await this.waitForHidden(this.spinner);
    await this.waitForVisible(this.heading);
  }

  /** Заполнить поля формы создания вакансии */
  async fillVacancyForm({ title, company, salaryFrom, salaryTo, skills }) {
    if (title !== undefined) await this.type(this.titleInput, title);
    if (company !== undefined) await this.type(this.companyInput, company);
    if (salaryFrom !== undefined)
      await this.type(this.salaryFromInput, salaryFrom);
    if (salaryTo !== undefined) await this.type(this.salaryToInput, salaryTo);
    if (skills !== undefined) await this.type(this.skillsInput, skills);
  }

  async submitForm() {
    await this.click(this.submitButton);
  }

  getVacancyCardByTitle(title) {
    return this.vacancyItems.filter({
      has: this.page.locator("strong").getByText(title, { exact: true }),
    });
  }

  async getVacanciesCount() {
    return await this.vacancyItems.count();
  }

  async getFirstVacancyTitle() {
    const firstTitle = this.vacancyItems.first().locator("strong").first();
    await this.waitForVisible(firstTitle);
    return (await firstTitle.textContent()).trim();
  }

  /** Нажать кнопку Удал у первой вакансии в списке */
  async clickDeleteVacancyByTitle(title) {
    const deleteBtn = this.getVacancyCardByTitle(title).getByRole("button", {
      name: "Удал.",
    });
    await this.click(deleteBtn);
  }

  /** Получить сообщение встроенной HTML5-валидации поля «Название» */
  async getTitleValidationMessage() {
    return await this.getValidationMessage(this.titleInput);
  }
}

module.exports = { VacanciesPage };
