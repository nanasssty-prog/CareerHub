class BasePage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    this.page = page;
    this.defaultTimeout = 10000;
  }

  /** Открытие страницы по относительному или полному URL */
  async open(path = "/") {
    await this.page.goto(path, { waitUntil: "domcontentloaded" });
  }

  /** Ожидание видимости элемента */
  async waitForVisible(locator, timeout = this.defaultTimeout) {
    await locator.waitFor({ state: "visible", timeout });
  }

  /** Ожидание исчезновения элемента (напр, спиннера загрузки) */
  async waitForHidden(locator, timeout = this.defaultTimeout) {
    await locator.waitFor({ state: "hidden", timeout });
  }

  /** Очистка текстового поля и ввод текста */
  async type(locator, text) {
    await this.waitForVisible(locator);
    await locator.clear();
    await locator.fill(String(text));
  }

  /** Клик по кнопке или ссылке */
  async click(locator) {
    await this.waitForVisible(locator);
    await locator.click();
  }

  /** Чтение текущего значения текстового поля */
  async getValue(locator) {
    await this.waitForVisible(locator);
    return await locator.inputValue();
  }

  /** Выбор опции в выпадающем списке по видимому тексту */
  async selectByVisibleText(locator, label) {
    await this.waitForVisible(locator);
    await locator.selectOption({ label });
  }

  /** Получение текста встроенной HTML5-валидации поля */
  async getValidationMessage(locator) {
    await this.waitForVisible(locator);
    return await locator.evaluate((el) => el.validationMessage);
  }
}

module.exports = { BasePage };
