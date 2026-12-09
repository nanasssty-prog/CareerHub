const mongoose = require("mongoose");
const { sequelize } = require("../models/postgres");

async function connectDatabases() {
  await sequelize.authenticate();
  console.log("PostgreSQL подключён успешно.");

  const mongoUri = (process.env.MONGO_URI || "").trim();
  if (!mongoUri) {
    throw new Error("Переменная окружения MONGO_URI не задана.");
  }

  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 10000,
    });
    console.log(`MongoDB подключена успешно (БД: ${mongoose.connection.name}).`);
  }
}

async function disconnectDatabases() {
  await sequelize.close().catch(() => {});
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect().catch(() => {});
  }
}

module.exports = {
  connectDatabases,
  disconnectDatabases,
};

