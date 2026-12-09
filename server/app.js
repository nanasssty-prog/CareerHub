const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const mongoose = require("mongoose");
const { sequelize } = require("./models/postgres");

const authRoutes = require("./routes/auth");
const usersRoutes = require("./routes/users");
const resumesRoutes = require("./routes/resumes");
const connectionsRoutes = require("./routes/connections");
const vacanciesRoutes = require("./routes/vacancies");
const postsRoutes = require("./routes/posts");
const adminRoutes = require("./routes/admin");
const authMiddleware = require("./middleware/auth");
const errorHandler = require("./middleware/errorHandler");

const app = express();

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  }),
);

const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(",").map((s) => s.trim())
  : "*";

app.use(
  cors({
    origin: allowedOrigins,
    credentials: allowedOrigins !== "*",
  }),
);

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

app.use("/api/auth", authRoutes);
app.use("/api/users", usersRoutes);
app.use("/api/resumes", resumesRoutes);
app.use("/api/connections", connectionsRoutes);
app.use("/api/vacancies", vacanciesRoutes);
app.use("/api/posts", postsRoutes);
app.use("/api/admin", adminRoutes);

app.get("/api/profile", authMiddleware, (req, res) => {
  res.json({
    message: "Успешный доступ к защищённому маршруту",
    user: req.user,
  });
});

async function healthHandler(req, res) {
  let postgresOk = false;
  try {
    await sequelize.authenticate();
    postgresOk = true;
  } catch {
    postgresOk = false;
  }

  const mongoOk = mongoose.connection.readyState === 1;
  const healthy = postgresOk && mongoOk;

  res.status(healthy ? 200 : 503).json({
    status: healthy ? "ok" : "degraded",
    databases: {
      postgres: postgresOk,
      mongodb: mongoOk,
    },
  });
}

app.get("/api/health", healthHandler);
app.get("/health", healthHandler);

app.use((req, res) => {
  res.status(404).json({ error: `Маршрут ${req.method} ${req.originalUrl} не найден.` });
});

app.use(errorHandler);

module.exports = app;

