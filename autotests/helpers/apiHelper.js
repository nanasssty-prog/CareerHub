const API_URL = process.env.API_URL || "http://localhost:3000";

// Данные существующего администратора из основной БД
const ADMIN_CREDENTIALS = {
  email: "admin1@test.com",
  password: "123",
};

/** Получить JWT-токен администратора */
async function loginAsAdmin(request) {
  const response = await request.post(`${API_URL}/auth/login`, {
    data: ADMIN_CREDENTIALS,
  });
  if (!response.ok()) {
    throw new Error(`Ошибка авторизации админа: HTTP ${response.status()}`);
  }
  const body = await response.json();
  return body.token || body.accessToken;
}

/** Создать тестовую вакансию напрямую через API */
async function createVacancyViaApi(request, vacancyData) {
  const response = await request.post(`${API_URL}/vacancies`, {
    data: vacancyData,
  });
  if (!response.ok()) {
    throw new Error(
      `Ошибка создания тестовой вакансии: HTTP ${response.status()}`,
    );
  }
  const body = await response.json();
  return {
    id: body.id ?? body.vacancy?.id ?? body.data?.id,
    data: body,
  };
}

/** Удалить тестовую вакансию по id с правами админа */
async function deleteVacancyViaApi(request, id, adminToken) {
  if (!id) return;
  const response = await request.delete(`${API_URL}/vacancies/${id}`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  if (!response.ok() && response.status() !== 404) {
    throw new Error(
      `Ошибка удаления тестовой вакансии #${id}: HTTP ${response.status()}`,
    );
  }
}

module.exports = {
  loginAsAdmin,
  createVacancyViaApi,
  deleteVacancyViaApi,
};
