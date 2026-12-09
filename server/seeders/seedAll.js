require("dotenv").config();

const bcrypt = require("bcrypt");
const { connectDatabases, disconnectDatabases } = require("../config/db");
const { User, Resume, Connection } = require("../models/postgres");
const Vacancy = require("../models/mongo/vacancy");
const Post = require("../models/mongo/post");
const Message = require("../models/mongo/message");

async function seedAll() {
  await connectDatabases();

  console.log("=== Заполнение PostgreSQL (Users, Resumes, Connections) ===");

  const demoPasswordHash = await bcrypt.hash("123456", 10);

  const usersData = [
    {
      email: "anna@careerhub.by",
      fullName: "Анна Ковалёва",
      role: "employee",
      headline: "Frontend-разработчик (React / TypeScript)",
      company: "В поиске новых проектов",
      location: "Минск, Беларусь",
      bio: "Разрабатываю современные SPA-приложения на React, увлекаюсь UX-дизайном и оптимизацией производительности веб-интерфейсов.",
    },
    {
      email: "hr@techminsk.by",
      fullName: "Дмитрий Соколов",
      role: "employer",
      headline: "Lead Tech Recruiter в TechMinsk Solutions",
      company: "TechMinsk Solutions",
      location: "Минск, Беларусь",
      bio: "Формирую продуктовые инженерные команды в Беларуси. Открыт к нетворкингу с JS/TS, Node.js и QA-специалистами.",
    },
    {
      email: "admin@careerhub.by",
      fullName: "Елена Морозова",
      role: "admin",
      headline: "Администратор платформы CareerHub",
      company: "CareerHub",
      location: "Минск, Беларусь",
      bio: "Модерация контента, контроль качества вакансий и поддержка профессионального сообщества.",
    },
    {
      email: "maxim@careerhub.by",
      fullName: "Максим Петров",
      role: "employee",
      headline: "Node.js Backend Engineer (PostgreSQL, MongoDB)",
      company: "FinTech Labs",
      location: "Гродно, Беларусь",
      bio: "Проектирую высоконагруженные REST API, работаю с гибридными хранилищами PostgreSQL и MongoDB, Docker и CI/CD.",
    },
    {
      email: "olga@belcloud.by",
      fullName: "Ольга Савицкая",
      role: "employer",
      headline: "HR Business Partner в BelCloud Systems",
      company: "BelCloud Systems",
      location: "Брест / Удалённо",
      bio: "Развиваем облачную платформу и ищем инициативных разработчиков, бизнес-аналитиков и DevOps-инженеров.",
    },
  ];

  const userByEmail = {};
  for (const data of usersData) {
    const [user] = await User.findOrCreate({
      where: { email: data.email },
      defaults: { ...data, passwordHash: demoPasswordHash },
    });
    userByEmail[data.email] = user;
  }

  const anna = userByEmail["anna@careerhub.by"];
  const dmitry = userByEmail["hr@techminsk.by"];
  const admin = userByEmail["admin@careerhub.by"];
  const maxim = userByEmail["maxim@careerhub.by"];
  const olga = userByEmail["olga@belcloud.by"];

  const resumesData = [
    {
      userId: anna.id,
      title: "Frontend Developer (React / Vite)",
      name: anna.fullName,
      skills: ["React", "JavaScript", "TypeScript", "Bootstrap", "REST API", "Git"],
      experience: "2 года коммерческой разработки",
      education: "БГУИР, Инженер-программист",
      about: "Создаю адаптивные интерфейсы, работаю с Context API, React Router, Axios и WebSocket-чатами.",
      salaryExpected: 1800,
      views: 24,
    },
    {
      userId: maxim.id,
      title: "Backend Node.js Developer",
      name: maxim.fullName,
      skills: ["Node.js", "Express", "PostgreSQL", "MongoDB", "Docker", "JWT"],
      experience: "3 года (FinTech и SaaS)",
      education: "БГУ, Прикладная математика и информатика",
      about: "Специализируюсь на проектировании REST API, интеграции SQL/NoSQL баз данных и контейнеризации.",
      salaryExpected: 2600,
      views: 41,
    },
    {
      userId: anna.id,
      title: "Junior Fullstack JavaScript Developer",
      name: anna.fullName,
      skills: ["React", "Node.js", "Express", "SQL", "HTML/CSS"],
      experience: "1.5 года (учебные и фриланс-проекты)",
      education: "БГУИР, ФИТУ",
      about: "Готова развиваться в fullstack-команде, уверенно работаю с клиентской и серверной частями.",
      salaryExpected: 1300,
      views: 15,
    },
  ];

  let annaMainResume = null;
  for (const r of resumesData) {
    const existing = await Resume.findOne({
      where: { userId: r.userId, title: r.title },
    });
    const saved = existing || (await Resume.create(r));
    if (r.userId === anna.id && !annaMainResume) {
      annaMainResume = saved;
    }
  }

  const connectionsData = [
    { requesterId: anna.id, recipientId: maxim.id, status: "accepted" },
    { requesterId: dmitry.id, recipientId: anna.id, status: "accepted" },
    { requesterId: olga.id, recipientId: anna.id, status: "pending" },
    { requesterId: maxim.id, recipientId: dmitry.id, status: "accepted" },
  ];

  for (const c of connectionsData) {
    const existing = await Connection.findOne({
      where: { requesterId: c.requesterId, recipientId: c.recipientId },
    });
    if (!existing) {
      await Connection.create(c);
    }
  }

  console.log("=== Заполнение MongoDB (Vacancies, Posts, Messages) ===");

  const vacanciesData = [
    {
      authorId: dmitry.id,
      authorName: dmitry.fullName,
      title: "Middle Frontend Developer (React)",
      companyName: "TechMinsk Solutions",
      description:
        "Разработка клиентской части корпоративной SaaS-платформы на React 19, интеграция с REST API и WebSocket, участие в код-ревью.",
      location: "Минск / Гибрид",
      employmentType: "Полная занятость",
      experienceLevel: "Middle",
      salaryFrom: 1800,
      salaryTo: 2500,
      skillsRequired: "React, JavaScript, TypeScript, REST API, Bootstrap",
      responses: [
        {
          candidateId: anna.id,
          candidateName: anna.fullName,
          candidateEmail: anna.email,
          resumeId: annaMainResume ? annaMainResume.id : null,
          resumeTitle: annaMainResume ? annaMainResume.title : "Frontend Developer",
          coverLetter:
            "Здравствуйте! Имею 2 года опыта с React и Vite, с радостью пройду техническое интервью.",
          status: "invited",
        },
      ],
    },
    {
      authorId: dmitry.id,
      authorName: dmitry.fullName,
      title: "Backend Node.js Engineer",
      companyName: "TechMinsk Solutions",
      description:
        "Проектирование микросервисов на Node.js/Express, работа с PostgreSQL (Sequelize) и MongoDB (Mongoose), настройка Docker.",
      location: "Минск, офис / Удалённо",
      employmentType: "Полная занятость",
      experienceLevel: "Middle",
      salaryFrom: 2200,
      salaryTo: 3200,
      skillsRequired: "Node.js, Express, PostgreSQL, MongoDB, Docker",
      responses: [
        {
          candidateId: maxim.id,
          candidateName: maxim.fullName,
          candidateEmail: maxim.email,
          resumeId: null,
          resumeTitle: "Backend Node.js Developer",
          coverLetter:
            "Добрый день! Работаю с аналогичным гибридным стеком PostgreSQL + MongoDB, готов обсудить задачи.",
          status: "pending",
        },
      ],
    },
    {
      authorId: olga.id,
      authorName: olga.fullName,
      title: "Junior Fullstack JavaScript Developer",
      companyName: "BelCloud Systems",
      description:
        "Отличный старт для начинающего разработчика с ментором: участие в развитии внутреннего портала на React + Node.js.",
      location: "Удалённая работа",
      employmentType: "Удалённая работа",
      experienceLevel: "Junior",
      salaryFrom: 900,
      salaryTo: 1400,
      skillsRequired: "JavaScript, React, Node.js, SQL, Git",
      responses: [],
    },
    {
      authorId: olga.id,
      authorName: olga.fullName,
      title: "QA Automation Engineer (Playwright)",
      companyName: "BelCloud Systems",
      description:
        "Автоматизация сквозного E2E и API тестирования веб-приложений, интеграция автотестов в CI/CD пайплайны GitHub Actions.",
      location: "Минск / Удалённо",
      employmentType: "Полная занятость",
      experienceLevel: "Middle",
      salaryFrom: 1600,
      salaryTo: 2300,
      skillsRequired: "Playwright, Jest, JavaScript, REST API, CI/CD",
      responses: [],
    },
  ];

  for (const v of vacanciesData) {
    const existing = await Vacancy.findOne({
      title: v.title,
      companyName: v.companyName,
    });
    if (!existing) {
      await Vacancy.create(v);
    } else if (!existing.authorId) {
      existing.authorId = v.authorId;
      existing.authorName = v.authorName;
      existing.description = existing.description || v.description;
      existing.location = existing.location || v.location;
      await existing.save();
    }
  }

  const existingPostsCount = await Post.countDocuments();
  if (existingPostsCount === 0) {
    await Post.insertMany([
      {
        authorId: dmitry.id,
        authorName: dmitry.fullName,
        authorHeadline: dmitry.headline,
        authorRole: dmitry.role,
        content:
          "Открыли набор в продуктовую команду TechMinsk Solutions! Ищем Frontend (React) и Backend (Node.js) разработчиков. Делитесь резюме в разделе «Вакансии» или пишите в чат комнаты «Вопросы по вакансиям».",
        tags: ["вакансии", "React", "NodeJS", "Минск"],
        likes: [anna.id, maxim.id],
        comments: [
          {
            authorId: anna.id,
            authorName: anna.fullName,
            authorRole: anna.role,
            text: "Уже отправила отклик на Frontend-позицию, спасибо за публикацию!",
          },
        ],
      },
      {
        authorId: maxim.id,
        authorName: maxim.fullName,
        authorHeadline: maxim.headline,
        authorRole: maxim.role,
        content:
          "Делюсь опытом гибридной архитектуры БД: для пользователей, связей и резюме отлично подходит PostgreSQL (строгие внешние ключи и транзакции), а для вакансий с откликами, ленты постов и сообщений чата — MongoDB со вложенными документами.",
        tags: ["PostgreSQL", "MongoDB", "архитектура", "backend"],
        likes: [anna.id, dmitry.id, olga.id, admin.id],
        comments: [
          {
            authorId: olga.id,
            authorName: olga.fullName,
            authorRole: olga.role,
            text: "Очень грамотный подход — полиглотное хранение отлично масштабируется!",
          },
        ],
      },
      {
        authorId: anna.id,
        authorName: anna.fullName,
        authorHeadline: anna.headline,
        authorRole: anna.role,
        content:
          "Завершила рефакторинг SPA-интерфейса на React 19 + React Router + Bootstrap 5. Буду рада новым профессиональным контактам и обмену опытом с коллегами!",
        tags: ["Frontend", "React", "нетворкинг", "карьера"],
        likes: [maxim.id, dmitry.id],
        comments: [],
      },
    ]);
  }

  const nonSystemMessages = await Message.countDocuments({ isSystem: false });
  if (nonSystemMessages === 0) {
    await Message.insertMany([
      {
        room: "general",
        senderId: admin.id,
        sender: admin.fullName,
        senderRole: admin.role,
        text: "Добро пожаловать в профессиональное сообщество CareerHub! Обсуждайте карьеру, проекты и делитесь опытом.",
        isSystem: false,
      },
      {
        room: "vacancies",
        senderId: dmitry.id,
        sender: dmitry.fullName,
        senderRole: dmitry.role,
        text: "Всем привет! Готов ответить на вопросы по вакансиям TechMinsk Solutions и тестовым заданиям.",
        isSystem: false,
      },
      {
        room: "interviews",
        senderId: maxim.id,
        sender: maxim.fullName,
        senderRole: maxim.role,
        text: "Совет перед собеседованием по Node.js: обязательно повторите Event Loop, индексы в PostgreSQL и работу JWT.",
        isSystem: false,
      },
    ]);
  }

  console.log("=== Сидирование успешно завершено! ===");
  console.log("Демо-аккаунты (пароль для всех: 123456):");
  console.log("  Соискатель:    anna@careerhub.by");
  console.log("  Работодатель:  hr@techminsk.by");
  console.log("  Администратор: admin@careerhub.by");
}

seedAll()
  .then(() => disconnectDatabases())
  .then(() => process.exit(0))
  .catch(async (err) => {
    console.error("Ошибка сидирования:", err);
    await disconnectDatabases();
    process.exit(1);
  });

