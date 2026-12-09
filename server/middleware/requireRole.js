module.exports = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: "Пользователь не авторизован." });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Доступ запрещён. Требуется роль: ${allowedRoles.join(" или ")}.`,
      });
    }

    return next();
  };
};
