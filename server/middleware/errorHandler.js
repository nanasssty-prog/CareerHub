module.exports = (err, req, res, next) => {
  if (process.env.NODE_ENV !== "test") {
    console.error("Глобальный перехват ошибки:", err.stack || err.message);
  }

  if (err.name === "CastError") {
    return res.status(400).json({
      success: false,
      error: "Некорректный формат идентификатора.",
    });
  }

  if (err.name === "ValidationError") {
    return res.status(400).json({
      success: false,
      error: "Ошибка валидации данных.",
      message: err.message,
    });
  }

  if (err.name === "SequelizeUniqueConstraintError") {
    return res.status(409).json({
      success: false,
      error: "Запись с такими уникальными данными уже существует.",
    });
  }

  const status = err.status || 500;
  return res.status(status).json({
    success: false,
    error: err.message || "На сервере произошла внутренняя ошибка.",
  });
};

