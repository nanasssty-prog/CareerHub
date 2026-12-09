const Vacancy = require("../models/mongo/vacancy");
const { Resume, User } = require("../models/postgres");

function serializeVacancyForUser(vacancyDoc, reqUser) {
  const obj = vacancyDoc.toJSON ? vacancyDoc.toJSON() : { ...vacancyDoc };
  const allResponses = Array.isArray(obj.responses) ? obj.responses : [];
  obj.responsesCount = allResponses.length;

  const isOwnerOrAdmin =
    reqUser && (reqUser.role === "admin" || obj.authorId === reqUser.id);

  if (isOwnerOrAdmin) {
    obj.responses = allResponses;
  } else if (reqUser) {
    obj.responses = allResponses.filter((r) => r.candidateId === reqUser.id);
  } else {
    obj.responses = [];
  }

  return obj;
}

exports.getAllVacancies = async (req, res, next) => {
  try {
    const { search, employmentType, experienceLevel, mine } = req.query;
    const query = {};

    if (search && search.trim()) {
      const regex = { $regex: search.trim(), $options: "i" };
      query.$or = [
        { title: regex },
        { companyName: regex },
        { skillsRequired: regex },
        { description: regex },
        { location: regex },
      ];
    }

    if (employmentType && employmentType !== "all") {
      query.employmentType = employmentType;
    }

    if (experienceLevel && experienceLevel !== "all") {
      query.experienceLevel = experienceLevel;
    }

    if (mine === "true" && req.user) {
      query.authorId = req.user.id;
    }

    const vacancies = await Vacancy.find(query).sort({ createdAt: -1 });
    return res.json(vacancies.map((v) => serializeVacancyForUser(v, req.user)));
  } catch (error) {
    return next(error);
  }
};

exports.getVacancyById = async (req, res, next) => {
  try {
    const vacancy = await Vacancy.findById(req.params.id);
    if (!vacancy) {
      return res.status(404).json({ error: "Вакансия не найдена." });
    }
    return res.json(serializeVacancyForUser(vacancy, req.user));
  } catch (error) {
    return next(error);
  }
};

exports.createVacancy = async (req, res, next) => {
  try {
    const {
      title,
      companyName,
      description = "",
      location = "",
      employmentType = "Полная занятость",
      experienceLevel = "Middle",
      salaryFrom,
      salaryTo,
      skillsRequired = "",
    } = req.body;

    const user = await User.findByPk(req.user.id);
    const newVacancy = await Vacancy.create({
      authorId: req.user.id,
      authorName: user?.fullName || req.user.fullName || "Работодатель",
      title: String(title).trim(),
      companyName: String(companyName).trim(),
      description: String(description).trim(),
      location: String(location).trim(),
      employmentType,
      experienceLevel,
      salaryFrom: salaryFrom ? Number(salaryFrom) : null,
      salaryTo: salaryTo ? Number(salaryTo) : null,
      skillsRequired: String(skillsRequired).trim(),
      responses: [],
    });

    return res.status(201).json(newVacancy);
  } catch (error) {
    return next(error);
  }
};

exports.updateVacancy = async (req, res, next) => {
  try {
    const vacancy = await Vacancy.findById(req.params.id);
    if (!vacancy) {
      return res.status(404).json({ error: "Вакансия не найдена." });
    }

    if (vacancy.authorId !== req.user.id && req.user.role !== "admin") {
      return res
        .status(403)
        .json({ error: "Вы можете редактировать только свои вакансии." });
    }

    const {
      title,
      companyName,
      description,
      location,
      employmentType,
      experienceLevel,
      salaryFrom,
      salaryTo,
      skillsRequired,
    } = req.body;

    vacancy.title = title !== undefined ? String(title).trim() : vacancy.title;
    vacancy.companyName =
      companyName !== undefined
        ? String(companyName).trim()
        : vacancy.companyName;
    vacancy.description =
      description !== undefined
        ? String(description).trim()
        : vacancy.description;
    vacancy.location =
      location !== undefined ? String(location).trim() : vacancy.location;
    if (employmentType) vacancy.employmentType = employmentType;
    if (experienceLevel) vacancy.experienceLevel = experienceLevel;
    vacancy.salaryFrom =
      salaryFrom !== undefined
        ? salaryFrom
          ? Number(salaryFrom)
          : null
        : vacancy.salaryFrom;
    vacancy.salaryTo =
      salaryTo !== undefined
        ? salaryTo
          ? Number(salaryTo)
          : null
        : vacancy.salaryTo;
    vacancy.skillsRequired =
      skillsRequired !== undefined
        ? String(skillsRequired).trim()
        : vacancy.skillsRequired;

    await vacancy.save();
    return res.json(vacancy);
  } catch (error) {
    return next(error);
  }
};

exports.deleteVacancy = async (req, res, next) => {
  try {
    const vacancy = await Vacancy.findById(req.params.id);
    if (!vacancy) {
      return res.status(404).json({ error: "Вакансия не найдена." });
    }

    if (vacancy.authorId !== req.user.id && req.user.role !== "admin") {
      return res
        .status(403)
        .json({ error: "Удалять вакансию может только её автор или администратор." });
    }

    await vacancy.deleteOne();
    return res.json({ message: "Вакансия успешно удалена." });
  } catch (error) {
    return next(error);
  }
};

exports.applyToVacancy = async (req, res, next) => {
  try {
    const vacancy = await Vacancy.findById(req.params.id);
    if (!vacancy) {
      return res.status(404).json({ error: "Вакансия не найдена." });
    }

    const alreadyApplied = vacancy.responses.some(
      (r) => r.candidateId === req.user.id,
    );
    if (alreadyApplied) {
      return res
        .status(409)
        .json({ error: "Вы уже откликнулись на эту вакансию." });
    }

    const user = await User.findByPk(req.user.id);
    const { coverLetter = "", resumeId = null } = req.body || {};

    let resumeTitle = "";
    let validResumeId = null;
    if (resumeId) {
      const resume = await Resume.findByPk(Number(resumeId));
      if (resume) {
        validResumeId = resume.id;
        resumeTitle = resume.title;
      }
    }

    vacancy.responses.push({
      candidateId: req.user.id,
      candidateName: user?.fullName || req.user.fullName || "Кандидат",
      candidateEmail: user?.email || req.user.email || "",
      resumeId: validResumeId,
      resumeTitle,
      coverLetter: String(coverLetter).trim(),
      status: "pending",
    });

    await vacancy.save();

    return res.status(201).json({
      message: "Отклик успешно отправлен!",
      vacancy: serializeVacancyForUser(vacancy, req.user),
    });
  } catch (error) {
    return next(error);
  }
};

exports.updateResponseStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!["pending", "invited", "rejected"].includes(status)) {
      return res.status(400).json({ error: "Некорректный статус отклика." });
    }

    const vacancy = await Vacancy.findById(req.params.id);
    if (!vacancy) {
      return res.status(404).json({ error: "Вакансия не найдена." });
    }

    if (vacancy.authorId !== req.user.id && req.user.role !== "admin") {
      return res
        .status(403)
        .json({ error: "Менять статус отклика может только автор вакансии или админ." });
    }

    const responseItem = vacancy.responses.id(req.params.responseId);
    if (!responseItem) {
      return res.status(404).json({ error: "Отклик не найден." });
    }

    responseItem.status = status;
    await vacancy.save();

    return res.json({ message: "Статус отклика обновлён.", vacancy });
  } catch (error) {
    return next(error);
  }
};

