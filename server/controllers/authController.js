const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { User } = require("../models/postgres");

function signToken(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
    },
    process.env.JWT_SECRET,
    { expiresIn: "12h" },
  );
}

exports.register = async (req, res, next) => {
  try {
    const {
      email,
      password,
      fullName,
      role = "employee",
      headline = "",
      company = "",
      location = "",
    } = req.body;

    const normalizedEmail = String(email).trim().toLowerCase();
    const existingUser = await User.findOne({
      where: { email: normalizedEmail },
    });
    if (existingUser) {
      return res
        .status(409)
        .json({ error: "Пользователь с таким email уже существует." });
    }

    const allowedRoles = ["employee", "employer"];
    if (!allowedRoles.includes(role)) {
      return res
        .status(403)
        .json({ error: "Самостоятельная регистрация с данной ролью запрещена." });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const newUser = await User.create({
      email: normalizedEmail,
      passwordHash,
      fullName: String(fullName).trim(),
      role,
      headline: String(headline).trim(),
      company: String(company).trim(),
      location: String(location).trim(),
    });

    const token = signToken(newUser);
    return res.status(201).json({
      token,
      user: newUser.toSafeJSON(),
    });
  } catch (error) {
    return next(error);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = String(email).trim().toLowerCase();

    const user = await User.findOne({ where: { email: normalizedEmail } });
    if (!user) {
      return res.status(401).json({ error: "Неверный email или пароль." });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ error: "Неверный email или пароль." });
    }

    const token = signToken(user);
    return res.json({
      token,
      user: user.toSafeJSON(),
    });
  } catch (error) {
    return next(error);
  }
};

exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.user.id);
    if (!user) {
      return res.status(404).json({ error: "Пользователь не найден." });
    }
    return res.json({ user: user.toSafeJSON() });
  } catch (error) {
    return next(error);
  }
};

