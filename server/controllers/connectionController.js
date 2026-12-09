const { Op } = require("sequelize");
const { Connection, User } = require("../models/postgres");

exports.getMyConnections = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const connections = await Connection.findAll({
      where: {
        [Op.or]: [{ requesterId: userId }, { recipientId: userId }],
      },
      include: [
        {
          model: User,
          as: "requester",
          attributes: ["id", "fullName", "email", "headline", "company", "location", "role"],
        },
        {
          model: User,
          as: "recipient",
          attributes: ["id", "fullName", "email", "headline", "company", "location", "role"],
        },
      ],
      order: [["updatedAt", "DESC"]],
    });

    return res.json(connections);
  } catch (error) {
    return next(error);
  }
};

exports.sendConnectionRequest = async (req, res, next) => {
  try {
    const requesterId = req.user.id;
    const recipientId = Number(req.body.recipientId);

    if (!recipientId || Number.isNaN(recipientId)) {
      return res.status(400).json({ error: "Не указан корректный recipientId." });
    }

    if (requesterId === recipientId) {
      return res
        .status(400)
        .json({ error: "Нельзя добавить в контакты самого себя." });
    }

    const recipient = await User.findByPk(recipientId);
    if (!recipient) {
      return res.status(404).json({ error: "Пользователь не найден." });
    }

    const existing = await Connection.findOne({
      where: {
        [Op.or]: [
          { requesterId, recipientId },
          { requesterId: recipientId, recipientId: requesterId },
        ],
      },
    });

    if (existing) {
      return res.status(409).json({
        error:
          existing.status === "accepted"
            ? "Пользователь уже в вашей сети контактов."
            : "Запрос на добавление в контакты уже отправлен.",
      });
    }

    const created = await Connection.create({
      requesterId,
      recipientId,
      status: "pending",
    });

    const full = await Connection.findByPk(created.id, {
      include: [
        {
          model: User,
          as: "requester",
          attributes: ["id", "fullName", "email", "headline", "company", "location", "role"],
        },
        {
          model: User,
          as: "recipient",
          attributes: ["id", "fullName", "email", "headline", "company", "location", "role"],
        },
      ],
    });

    return res.status(201).json(full);
  } catch (error) {
    return next(error);
  }
};

exports.acceptConnection = async (req, res, next) => {
  try {
    const connection = await Connection.findByPk(req.params.id);
    if (!connection) {
      return res.status(404).json({ error: "Запрос на контакт не найден." });
    }

    if (connection.recipientId !== req.user.id && req.user.role !== "admin") {
      return res
        .status(403)
        .json({ error: "Принять запрос может только получатель." });
    }

    await connection.update({ status: "accepted" });
    return res.json(connection);
  } catch (error) {
    return next(error);
  }
};

exports.removeConnection = async (req, res, next) => {
  try {
    const connection = await Connection.findByPk(req.params.id);
    if (!connection) {
      return res.status(404).json({ error: "Контакт не найден." });
    }

    const isParticipant =
      connection.requesterId === req.user.id ||
      connection.recipientId === req.user.id;

    if (!isParticipant && req.user.role !== "admin") {
      return res.status(403).json({ error: "Недостаточно прав для удаления контакта." });
    }

    await connection.destroy();
    return res.json({ message: "Контакт удалён из сети." });
  } catch (error) {
    return next(error);
  }
};
