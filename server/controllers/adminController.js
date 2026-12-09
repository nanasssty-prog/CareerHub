const { User, Resume, Connection } = require("../models/postgres");
const Vacancy = require("../models/mongo/vacancy");
const Post = require("../models/mongo/post");
const Message = require("../models/mongo/message");

exports.getStats = async (req, res, next) => {
  try {
    const [
      usersCount,
      resumesCount,
      connectionsCount,
      vacanciesCount,
      postsCount,
      messagesCount,
    ] = await Promise.all([
      User.count(),
      Resume.count(),
      Connection.count({ where: { status: "accepted" } }),
      Vacancy.countDocuments(),
      Post.countDocuments(),
      Message.countDocuments({ isSystem: false }),
    ]);

    return res.json({
      postgres: {
        users: usersCount,
        resumes: resumesCount,
        connections: connectionsCount,
      },
      mongodb: {
        vacancies: vacanciesCount,
        posts: postsCount,
        messages: messagesCount,
      },
    });
  } catch (error) {
    return next(error);
  }
};

exports.getUsers = async (req, res, next) => {
  try {
    const users = await User.findAll({
      attributes: { exclude: ["passwordHash"] },
      order: [["id", "ASC"]],
    });
    return res.json(users);
  } catch (error) {
    return next(error);
  }
};

exports.updateUserRole = async (req, res, next) => {
  try {
    const { role } = req.body;
    if (!["employee", "employer", "admin"].includes(role)) {
      return res.status(400).json({ error: "Недопустимая роль." });
    }

    const user = await User.findByPk(req.params.id);
    if (!user) {
      return res.status(404).json({ error: "Пользователь не найден." });
    }

    if (user.id === req.user.id && role !== "admin") {
      return res
        .status(400)
        .json({ error: "Нельзя снять права администратора с самого себя." });
    }

    await user.update({ role });
    return res.json({ user: user.toSafeJSON() });
  } catch (error) {
    return next(error);
  }
};

exports.deleteUser = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) {
      return res.status(404).json({ error: "Пользователь не найден." });
    }

    if (user.id === req.user.id) {
      return res
        .status(400)
        .json({ error: "Нельзя удалить собственный аккаунт администратора." });
    }

    await user.destroy();
    return res.json({ message: `Пользователь ${user.email} удалён.` });
  } catch (error) {
    return next(error);
  }
};
