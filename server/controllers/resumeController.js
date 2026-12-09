const { Op } = require("sequelize");
const { Resume, User } = require("../models/postgres");

function normalizeSkills(skills) {
  if (Array.isArray(skills)) {
    return skills.map((s) => String(s).trim()).filter(Boolean);
  }
  if (typeof skills === "string") {
    return skills
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

exports.getAllResumes = async (req, res, next) => {
  try {
    const { search, mine } = req.query;
    const where = {};

    if (mine === "true" && req.user) {
      where.userId = req.user.id;
    }

    const resumes = await Resume.findAll({
      where,
      include: [
        {
          model: User,
          as: "author",
          attributes: ["id", "fullName", "email", "headline", "location", "role"],
        },
      ],
      order: [["createdAt", "DESC"]],
    });

    let result = resumes.map((r) => r.get({ plain: true }));

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      result = result.filter((r) => {
        const skillsArr = Array.isArray(r.skills) ? r.skills : [];
        return (
          (r.title || "").toLowerCase().includes(q) ||
          (r.name || "").toLowerCase().includes(q) ||
          (r.about || "").toLowerCase().includes(q) ||
          skillsArr.some((s) => String(s).toLowerCase().includes(q))
        );
      });
    }

    return res.json(result);
  } catch (error) {
    return next(error);
  }
};

exports.getResumeById = async (req, res, next) => {
  try {
    const resume = await Resume.findByPk(req.params.id, {
      include: [
        {
          model: User,
          as: "author",
          attributes: ["id", "fullName", "email", "headline", "location", "role"],
        },
      ],
    });

    if (!resume) {
      return res
        .status(404)
        .json({ error: `Резюме с ID ${req.params.id} не найдено.` });
    }

    if (!req.user || req.user.id !== resume.userId) {
      await resume.increment("views", { by: 1 });
      await resume.reload();
    }

    return res.json(resume);
  } catch (error) {
    return next(error);
  }
};

exports.createResume = async (req, res, next) => {
  try {
    const {
      title,
      name,
      skills,
      experience = "",
      education = "",
      about = "",
      salaryExpected = null,
    } = req.body;

    const owner = await User.findByPk(req.user.id);
    const resume = await Resume.create({
      userId: req.user.id,
      title: String(title).trim(),
      name: String(name || owner?.fullName || req.user.fullName).trim(),
      skills: normalizeSkills(skills),
      experience: String(experience).trim(),
      education: String(education).trim(),
      about: String(about).trim(),
      salaryExpected: salaryExpected ? Number(salaryExpected) : null,
      views: 0,
    });

    const fullResume = await Resume.findByPk(resume.id, {
      include: [
        {
          model: User,
          as: "author",
          attributes: ["id", "fullName", "email", "headline", "location", "role"],
        },
      ],
    });

    return res.status(201).json(fullResume);
  } catch (error) {
    return next(error);
  }
};

exports.updateResume = async (req, res, next) => {
  try {
    const resume = await Resume.findByPk(req.params.id);
    if (!resume) {
      return res
        .status(404)
        .json({ error: `Резюме с ID ${req.params.id} не найдено.` });
    }

    if (resume.userId !== req.user.id && req.user.role !== "admin") {
      return res
        .status(403)
        .json({ error: "Вы можете редактировать только свои резюме." });
    }

    const {
      title,
      name,
      skills,
      experience,
      education,
      about,
      salaryExpected,
    } = req.body;

    await resume.update({
      title: title !== undefined ? String(title).trim() : resume.title,
      name: name !== undefined ? String(name).trim() : resume.name,
      skills: skills !== undefined ? normalizeSkills(skills) : resume.skills,
      experience:
        experience !== undefined
          ? String(experience).trim()
          : resume.experience,
      education:
        education !== undefined ? String(education).trim() : resume.education,
      about: about !== undefined ? String(about).trim() : resume.about,
      salaryExpected:
        salaryExpected !== undefined
          ? salaryExpected
            ? Number(salaryExpected)
            : null
          : resume.salaryExpected,
    });

    const fullResume = await Resume.findByPk(resume.id, {
      include: [
        {
          model: User,
          as: "author",
          attributes: ["id", "fullName", "email", "headline", "location", "role"],
        },
      ],
    });

    return res.json(fullResume);
  } catch (error) {
    return next(error);
  }
};

exports.deleteResume = async (req, res, next) => {
  try {
    const resume = await Resume.findByPk(req.params.id);
    if (!resume) {
      return res
        .status(404)
        .json({ error: `Резюме с ID ${req.params.id} не найдено.` });
    }

    if (resume.userId !== req.user.id && req.user.role !== "admin") {
      return res
        .status(403)
        .json({ error: "Вы можете удалять только свои резюме." });
    }

    await resume.destroy();
    return res.json({ message: `Резюме с ID ${req.params.id} успешно удалено.` });
  } catch (error) {
    return next(error);
  }
};

