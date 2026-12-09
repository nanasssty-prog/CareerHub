require("dotenv").config();

const common = {
  dialect: "postgres",
  logging: false,
};

module.exports = {
  development: process.env.DATABASE_URL
    ? {
        use_env_variable: "DATABASE_URL",
        ...common,
      }
    : {
        username: process.env.PG_USER || "careerhub_user",
        password: process.env.PG_PASSWORD || "careerhub_user_pass",
        database: process.env.PG_DATABASE || "CareerHub_DB",
        host: process.env.PG_HOST || "127.0.0.1",
        port: Number(process.env.PG_PORT || 5432),
        ...common,
      },
  test: process.env.DATABASE_URL
    ? {
        use_env_variable: "DATABASE_URL",
        ...common,
      }
    : {
        username: process.env.PG_USER || "careerhub_user",
        password: process.env.PG_PASSWORD || "careerhub_user_pass",
        database: process.env.PG_DATABASE || "CareerHub_DB",
        host: process.env.PG_HOST || "127.0.0.1",
        port: Number(process.env.PG_PORT || 5432),
        ...common,
      },
  production: process.env.DATABASE_URL
    ? {
        use_env_variable: "DATABASE_URL",
        ...common,
        dialectOptions:
          process.env.PG_SSL === "true"
            ? { ssl: { require: true, rejectUnauthorized: false } }
            : {},
      }
    : {
        username: process.env.PG_USER || "careerhub_user",
        password: process.env.PG_PASSWORD || "careerhub_user_pass",
        database: process.env.PG_DATABASE || "CareerHub_DB",
        host: process.env.PG_HOST || "postgres",
        port: Number(process.env.PG_PORT || 5432),
        ...common,
      },
};
