process.env.NODE_ENV = "test";
require("dotenv").config();

const request = require("supertest");
const bcrypt = require("bcrypt");
const app = require("../app");
const { connectDatabases, disconnectDatabases } = require("../config/db");
const { User, Resume, Connection } = require("../models/postgres");
const Vacancy = require("../models/mongo/vacancy");
const Post = require("../models/mongo/post");

describe("CareerHub REST API (PostgreSQL + MongoDB)", () => {
  const uniqueSuffix = Date.now();
  const employeeEmail = `test_emp_${uniqueSuffix}@careerhub.by`;
  const employerEmail = `test_hr_${uniqueSuffix}@careerhub.by`;
  const adminEmail = `test_admin_${uniqueSuffix}@careerhub.by`;
  const password = "TestPassword123";

  let employeeToken;
  let employerToken;
  let adminToken;
  let employeeId;
  let employerId;
  let adminId;
  let createdResumeId;
  let createdVacancyId;
  let createdPostId;
  let createdConnectionId;

  beforeAll(async () => {
    await connectDatabases();
  }, 20000);

  afterAll(async () => {
    if (createdVacancyId) await Vacancy.findByIdAndDelete(createdVacancyId).catch(() => {});
    if (createdPostId) await Post.findByIdAndDelete(createdPostId).catch(() => {});
    if (createdConnectionId) {
      await Connection.destroy({ where: { id: createdConnectionId } }).catch(() => {});
    }
    if (createdResumeId) {
      await Resume.destroy({ where: { id: createdResumeId } }).catch(() => {});
    }
    const ids = [employeeId, employerId, adminId].filter(Boolean);
    if (ids.length > 0) {
      await User.destroy({ where: { id: ids } }).catch(() => {});
    }
    await disconnectDatabases();
  }, 20000);

  test("GET /api/health возвращает статус ok для PostgreSQL и MongoDB", async () => {
    const res = await request(app).get("/api/health");
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe("ok");
    expect(res.body.databases.postgres).toBe(true);
    expect(res.body.databases.mongodb).toBe(true);
  });

  test("Регистрация (employee/employer), запрет саморегистрации admin и вход по JWT (PostgreSQL)", async () => {
    const empReg = await request(app).post("/api/auth/register").send({
      email: employeeEmail,
      password,
      fullName: "Тест Соискатель",
      role: "employee",
      headline: "React Developer",
    });
    expect(empReg.statusCode).toBe(201);
    expect(empReg.body.token).toBeTruthy();
    employeeToken = empReg.body.token;
    employeeId = empReg.body.user.id;

    const hrReg = await request(app).post("/api/auth/register").send({
      email: employerEmail,
      password,
      fullName: "Тест Работодатель",
      role: "employer",
      company: "TestCorp",
    });
    expect(hrReg.statusCode).toBe(201);
    employerToken = hrReg.body.token;
    employerId = hrReg.body.user.id;

    const admSelfReg = await request(app).post("/api/auth/register").send({
      email: adminEmail,
      password,
      fullName: "Тест Админ",
      role: "admin",
    });
    expect([400, 403]).toContain(admSelfReg.statusCode);

    const adminHash = await bcrypt.hash(password, 10);
    const createdAdmin = await User.create({
      email: adminEmail,
      passwordHash: adminHash,
      fullName: "Тест Админ",
      role: "admin",
    });
    adminId = createdAdmin.id;

    const admLogin = await request(app).post("/api/auth/login").send({
      email: adminEmail,
      password,
    });
    expect(admLogin.statusCode).toBe(200);
    adminToken = admLogin.body.token;

    const loginRes = await request(app).post("/api/auth/login").send({
      email: employeeEmail,
      password,
    });
    expect(loginRes.statusCode).toBe(200);
    expect(loginRes.body.user.email).toBe(employeeEmail);
  });

  test("Защищённый маршрут /api/auth/me отклоняет запрос без токена (401)", async () => {
    const res = await request(app).get("/api/auth/me");
    expect(res.statusCode).toBe(401);
  });

  test("Модуль 1 (PostgreSQL): создание и просмотр резюме с инкрементом счётчика views", async () => {
    const createRes = await request(app)
      .post("/api/resumes")
      .set("Authorization", `Bearer ${employeeToken}`)
      .send({
        title: "Jest Test Frontend Engineer",
        skills: ["React", "Node.js"],
        experience: "2 года",
        salaryExpected: 2000,
      });

    expect(createRes.statusCode).toBe(201);
    expect(createRes.body.userId).toBe(employeeId);
    createdResumeId = createRes.body.id;

    const viewRes = await request(app)
      .get(`/api/resumes/${createdResumeId}`)
      .set("Authorization", `Bearer ${employerToken}`);
    expect(viewRes.statusCode).toBe(200);
    expect(viewRes.body.views).toBe(1);
  });

  test("Модуль 2 (MongoDB): создание вакансии работодателем, RBAC-запрет для соискателя и подача отклика", async () => {
    const forbiddenRes = await request(app)
      .post("/api/vacancies")
      .set("Authorization", `Bearer ${employeeToken}`)
      .send({ title: "Нельзя", companyName: "Test" });
    expect(forbiddenRes.statusCode).toBe(403);

    const createRes = await request(app)
      .post("/api/vacancies")
      .set("Authorization", `Bearer ${employerToken}`)
      .send({
        title: "Jest Test Node.js Developer",
        companyName: "TestCorp",
        salaryFrom: 2000,
        salaryTo: 3000,
        skillsRequired: "Node.js, MongoDB",
      });
    expect(createRes.statusCode).toBe(201);
    createdVacancyId = createRes.body.id;

    const applyRes = await request(app)
      .post(`/api/vacancies/${createdVacancyId}/responses`)
      .set("Authorization", `Bearer ${employeeToken}`)
      .send({
        resumeId: createdResumeId,
        coverLetter: "Готов к собеседованию!",
      });
    expect(applyRes.statusCode).toBe(201);
    expect(applyRes.body.vacancy.responses.length).toBe(1);

    const guestVacRes = await request(app).get(`/api/vacancies/${createdVacancyId}`);
    expect(guestVacRes.statusCode).toBe(200);
    expect(guestVacRes.body.responsesCount).toBe(1);
    expect(guestVacRes.body.responses).toEqual([]);

    const responseId = applyRes.body.vacancy.responses[0]._id;
    const statusRes = await request(app)
      .patch(`/api/vacancies/${createdVacancyId}/responses/${responseId}`)
      .set("Authorization", `Bearer ${employerToken}`)
      .send({ status: "invited" });
    expect(statusRes.statusCode).toBe(200);
    expect(statusRes.body.vacancy.responses[0].status).toBe("invited");
  });

  test("Модуль 3 (Соцсеть — MongoDB Posts + PostgreSQL Connections): пост, лайк, комментарий и контакт", async () => {
    const postRes = await request(app)
      .post("/api/posts")
      .set("Authorization", `Bearer ${employeeToken}`)
      .send({
        content: "Тестовая публикация в профессиональной ленте CareerHub!",
        tags: ["тест", "карьера"],
      });
    expect(postRes.statusCode).toBe(201);
    createdPostId = postRes.body.id;

    const likeRes = await request(app)
      .post(`/api/posts/${createdPostId}/like`)
      .set("Authorization", `Bearer ${employerToken}`);
    expect(likeRes.statusCode).toBe(200);
    expect(likeRes.body.likes).toContain(employerId);

    const commentRes = await request(app)
      .post(`/api/posts/${createdPostId}/comments`)
      .set("Authorization", `Bearer ${employerToken}`)
      .send({ text: "Отличный пост!" });
    expect(commentRes.statusCode).toBe(201);
    expect(commentRes.body.comments.length).toBe(1);

    const connReq = await request(app)
      .post("/api/connections")
      .set("Authorization", `Bearer ${employeeToken}`)
      .send({ recipientId: employerId });
    expect(connReq.statusCode).toBe(201);
    createdConnectionId = connReq.body.id;

    const acceptRes = await request(app)
      .patch(`/api/connections/${createdConnectionId}/accept`)
      .set("Authorization", `Bearer ${employerToken}`);
    expect(acceptRes.statusCode).toBe(200);
    expect(acceptRes.body.status).toBe("accepted");
  });

  test("Админ-панель (RBAC): закрыта для обычного пользователя (403) и отдаёт статистику обеих БД для admin", async () => {
    const denied = await request(app)
      .get("/api/admin/stats")
      .set("Authorization", `Bearer ${employeeToken}`);
    expect(denied.statusCode).toBe(403);

    const allowed = await request(app)
      .get("/api/admin/stats")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(allowed.statusCode).toBe(200);
    expect(allowed.body.postgres.users).toBeGreaterThanOrEqual(3);
    expect(allowed.body.mongodb.vacancies).toBeGreaterThanOrEqual(1);
  });
});

