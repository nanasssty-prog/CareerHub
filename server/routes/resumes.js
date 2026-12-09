const express = require("express");
const resumeController = require("../controllers/resumeController");
const authMiddleware = require("../middleware/auth");
const requireRole = require("../middleware/requireRole");
const { validateBody } = require("../middleware/validate");

const router = express.Router();

router.get("/", authMiddleware.optionalAuth, resumeController.getAllResumes);
router.get("/:id", authMiddleware.optionalAuth, resumeController.getResumeById);

router.post(
  "/",
  authMiddleware,
  requireRole("employee", "admin"),
  validateBody({
    title: { required: true, minLength: 2, maxLength: 140 },
    salaryExpected: { number: true },
  }),
  resumeController.createResume,
);

router.put(
  "/:id",
  authMiddleware,
  requireRole("employee", "admin"),
  validateBody({
    title: { minLength: 2, maxLength: 140 },
    salaryExpected: { number: true },
  }),
  resumeController.updateResume,
);

router.delete(
  "/:id",
  authMiddleware,
  requireRole("employee", "admin"),
  resumeController.deleteResume,
);

module.exports = router;
