const mongoose = require("mongoose");

const responseSchema = new mongoose.Schema(
  {
    candidateId: { type: Number, default: null },
    candidateName: { type: String, required: true, trim: true },
    candidateEmail: { type: String, default: "", trim: true },
    resumeId: { type: Number, default: null },
    resumeTitle: { type: String, default: "" },
    coverLetter: { type: String, default: "", trim: true },
    status: {
      type: String,
      enum: ["pending", "invited", "rejected"],
      default: "pending",
    },
    appliedAt: { type: Date, default: Date.now },
  },
  { _id: true },
);

const vacancySchema = new mongoose.Schema(
  {
    authorId: { type: Number, default: null, index: true },
    authorName: { type: String, default: "Работодатель" },
    title: { type: String, required: true, trim: true },
    companyName: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },
    location: { type: String, default: "Минск / Удалённо", trim: true },
    employmentType: {
      type: String,
      enum: ["Полная занятость", "Частичная занятость", "Удалённая работа", "Стажировка"],
      default: "Полная занятость",
    },
    experienceLevel: {
      type: String,
      enum: ["Junior", "Middle", "Senior", "Lead", "Без опыта"],
      default: "Middle",
    },
    salaryFrom: { type: Number, default: null },
    salaryTo: { type: Number, default: null },
    skillsRequired: { type: String, default: "", trim: true },
    responses: [responseSchema],
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_, ret) => {
        ret.id = String(ret._id);
        return ret;
      },
    },
    toObject: {
      virtuals: true,
      transform: (_, ret) => {
        ret.id = String(ret._id);
        return ret;
      },
    },
  },
);

module.exports =
  mongoose.models.Vacancy || mongoose.model("Vacancy", vacancySchema);
