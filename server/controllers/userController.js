const { Op } = require("sequelize");
const { User, Resume, Connection } = require("../models/postgres");

exports.listUsers = async (req, res, next) => {
  try {
    const { search, role } = req.query;
    const where = {};

    if (role && ["employee", "employer", "admin"].includes(role)) {
      where.role = role;
    }

    if (search && search.trim()) {
      const q = `%${search.trim()}%`;
      where[Op.or] = [
        { fullName: { [Op.iLike]: q } },
        { headline: { [Op.iLike]: q } },
        { company: { [Op.iLike]: q } },
        { location: { [Op.iLike]: q } },
      ];
    }

    const users = await User.findAll({
      where,
      attributes: { exclude: ["passwordHash"] },
      order: [["createdAt", "DESC"]],
    });

    return res.json(users);
  } catch (error) {
    return next(error);
  }
};

exports.getUserProfile = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.params.id, {
      attributes: { exclude: ["passwordHash"] },
      include: [{ model: Resume, as: "resumes" }],
    });

    if (!user) {
      return res.status(404).json({ error: "Профиль не найден." });
    }

    const connectionsCount = await Connection.count({
      where: {
        status: "accepted",
        [Op.or]: [{ requesterId: user.id }, { recipientId: user.id }],
      },
    });

    return res.json({
      ...user.get({ plain: true }),
      connectionsCount,
    });
  } catch (error) {
    return next(error);
  }
};

exports.updateMyProfile = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.user.id);
    if (!user) {
      return res.status(404).json({ error: "Пользователь не найден." });
    }

    const { fullName, headline, company, location, bio } = req.body;
    await user.update({
      fullName: fullName !== undefined ? String(fullName).trim() : user.fullName,
      headline: headline !== undefined ? String(headline).trim() : user.headline,
      company: company !== undefined ? String(company).trim() : user.company,
      location: location !== undefined ? String(location).trim() : user.location,
      bio: bio !== undefined ? String(bio).trim() : user.bio,
    });

    return res.json({ user: user.toSafeJSON() });
  } catch (error) {
    return next(error);
  }
};
