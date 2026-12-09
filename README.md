# CareerHub — Социальная сеть для профессионалов (аналог LinkedIn)

Полнофункциональное full-stack веб-приложение с резюме, вакансиями, профессиональной лентой, сетью контактов и онлайн-чатом реального времени.

- **Репозиторий:** https://github.com/nanasssty-prog/CareerHub
- **MongoDB Atlas:** https://cloud.mongodb.com/v2/6af3bab7c6d57acfeaf583d3#/explorer/6af3bb47e74dea69b3ef3f7f/CareerHubMongoDB/vacancies/find

---

## Технологический стек

- **Frontend:** React 19, Vite 8, React Router, Bootstrap 5 + CSS Modules, Axios, Socket.IO Client
- **Backend:** Node.js, Express 5, Socket.IO 4, Helmet, CORS, JWT, bcrypt
- **Полиглотное хранение данных (PostgreSQL + MongoDB, 6 сущностей):**
  - **PostgreSQL (Sequelize):** `Users` (профили и роли), `Resumes` (резюме со счётчиком просмотров), `Connections` (сеть профессиональных контактов)
  - **MongoDB (Mongoose):** `vacancies` (вакансии со вложенными откликами `responses`), `posts` (лента с лайками и комментариями), `messages` (история Socket.IO-чата)
- **Инфраструктура и тесты:** Docker & Docker Compose, Nginx, Jest + Supertest, Render (`render.yaml`), Netlify (`client/public/_redirects`)

---

## Основные функциональные модули

1. **Аутентификация и RBAC:** регистрация (`employee`, `employer`), вход по JWT, роли `employee` (соискатель), `employer` (работодатель), `admin` (администратор), публичные (`/`, `/vacancies`, `/resumes`), гостевые (`/login`, `/register`), защищённые (`/profile`, `/chat`) и админский (`/admin`) маршруты.
2. **Социальная лента и сеть контактов (`/` и `/profile`):** публикация постов с тегами, фильтрация, лайки, комментарии, запросы и подтверждение профессиональных контактов.
3. **Вакансии и отклики (`/vacancies`):** поиск, фильтрация, сортировка, CRUD для работодателя/админа, отклик соискателя с прикреплением резюме, управление статусами откликов (`pending` / `invited` / `rejected`).
4. **Резюме и специалисты (`/resumes`):** каталог резюме, вкладка «Мои резюме», поиск по навыкам, счётчик просмотров (`views`), CRUD резюме для соискателя/админа.
5. **Онлайн-чат (`/chat`):** тематические комнаты реального времени на Socket.IO с проверкой JWT и сохранением истории в MongoDB.

---

## Способ 1: Запуск через Docker Compose (рекомендуется, VPN не требуется)

Поднимает весь стек одной командой с изолированной внутренней сетью `backend_net` для баз данных:
- `frontend` — React + Nginx (`http://localhost`)
- `backend` — Node.js + Express + Socket.IO (`http://localhost:3000`, автоматически выполняет миграции PostgreSQL и сидирование демо-данных)
- `postgres` — PostgreSQL 16 (том `pg_data`, внутри `backend_net`)
- `db` — MongoDB 7 (том `mongo_data`, внутри `backend_net`)
- `mongo-express` — веб-интерфейс MongoDB (`http://localhost:8081`)
- `adminer` — веб-интерфейс PostgreSQL (`http://localhost:8082`)

```bash
# 1. Клонировать репозиторий (ветка main)
git clone https://github.com/nanasssty-prog/CareerHub.git
cd CareerHub

# 2. Создать корневой .env из шаблона
cp .env.example .env    # в Windows PowerShell: copy .env.example .env

# 3. Собрать и запустить все контейнеры
docker compose up --build -d

# 4. Проверить статус контейнеров и healthcheck
docker compose ps
```

После запуска откройте:
- Веб-приложение: **http://localhost**
- Проверка здоровья API и обеих БД: **http://localhost:3000/api/health**
- Просмотр MongoDB (`mongo-express`): **http://localhost:8081**
- Просмотр PostgreSQL (`Adminer`): **http://localhost:8082**  
  *(Движок: `PostgreSQL`, Сервер: `postgres`, Пользователь: `careerhub_user`, Пароль: `careerhub_user_pass`, БД: `CareerHub_DB`)*

Остановка контейнеров:
```bash
docker compose down
```

---

## Способ 2: Локальный запуск на своей машине (без Docker)

### Требования
- **Node.js 20+** и **npm**
- **PostgreSQL 16** (запущенная служба) и **pgAdmin 4**
- Аккаунт **MongoDB Atlas** *(либо локально запущенный MongoDB)*

> **ВАЖНО про MongoDB Atlas:** для подключения к облачной базе **MongoDB Atlas** и входа в её веб-интерфейс (`cloud.mongodb.com`) **обязательно нужно включить VPN**! Без VPN подключение к кластеру Atlas может блокироваться или завершаться по таймауту.

### 1. Подготовка PostgreSQL
Убедитесь, что служба `postgresql-x64-16` запущена и создана база `CareerHub_DB` с пользователем `careerhub_user` и паролем `careerhub_user_pass` (параметры описаны в `server/config/config.js` и могут переопределяться переменными `PG_HOST`, `PG_PORT`, `PG_USER`, `PG_PASSWORD`, `PG_DATABASE`).

### 2. Настройка переменных окружения `server/.env`
Создайте файл `server/.env`:
```env
PORT=3000
JWT_SECRET=ваш_секретный_ключ_jwt
MONGO_URI=mongodb://<user>:<password>@<shard-hosts>/CareerHubMongoDB?ssl=true&replicaSet=atlas-nklg7a-shard-0&authSource=admin&retryWrites=true&w=majority
```
*(На Windows с Node.js 24 рекомендуется использовать стандартную строку `mongodb://` с указанием хостов шардов вместо `mongodb+srv://`, чтобы избежать ошибок DNS SRV-запросов.)*

В файле `client/.env` оставьте прокси-режим для Vite:
```env
VITE_API_URL=/api
VITE_SOCKET_URL=
```

### 3. Установка зависимостей, миграции и запуск
```bash
# Установка зависимостей сервера и клиента
cd server && npm install
cd ../client && npm install

# Миграции PostgreSQL и заполнение обеих БД демо-данными (включите VPN для MongoDB Atlas!)
cd ../server
npm run migrate
npm run seed

# Терминал 1 — запуск сервера (порт 3000)
npm run dev

# Терминал 2 — запуск клиента (порт 5173 с прокси /api и /socket.io на порт 3000)
cd ../client
npm run dev
```

Приложение откроется на **http://localhost:5173**.

---

## Как проверить данные в PostgreSQL и MongoDB

### PostgreSQL
- **pgAdmin 4:** `Servers → PostgreSQL 16 → Databases → CareerHub_DB → Schemas → public → Tables` → ПКМ на `Users`, `Resumes` или `Connections` → **View/Edit Data → All Rows**.
- **Консоль `psql`:**
  ```powershell
  & "C:\Program Files\PostgreSQL\16\bin\psql.exe" -h 127.0.0.1 -U careerhub_user -d CareerHub_DB
  ```
  SQL-запросы:
  ```sql
  SELECT id, "fullName", email, role FROM "Users";
  SELECT id, "userId", title, views FROM "Resumes";
  SELECT * FROM "Connections";
  ```
- **В Docker:** через Adminer на **http://localhost:8082** (сервер `postgres`).

### MongoDB
- **MongoDB Atlas (обязательно с включённым VPN):** откройте Data Explorer кластера → база `CareerHubMongoDB` → коллекции `vacancies`, `posts`, `messages`.
- **В Docker:** через `mongo-express` на **http://localhost:8081**.

---

## Демо-аккаунты (пароль для всех: `123456`)

| Роль | Email | Имя |
| :--- | :--- | :--- |
| Соискатель (`employee`) | `anna@careerhub.by` | Анна Ковалёва |
| Работодатель (`employer`) | `hr@techminsk.by` | Дмитрий Соколов |
| Администратор (`admin`) | `admin@careerhub.by` | Елена Морозова |

*(На странице `/login` также доступны кнопки быстрого демо-входа.)*

---

## Автотесты и проверка качества

```bash
# Интеграционные тесты REST API (Jest + Supertest, 7 тестов)
cd server && npm test

# Проверка ESLint и production-сборка клиента
cd client && npm run lint && npm run build
```
