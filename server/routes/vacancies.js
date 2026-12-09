const express = require("express");
const vacancyController = require("../controllers/vacancyController");
const authMiddleware = require("../middleware/auth");
const requireRole = require("../middleware/requireRole");
const { validateBody } = require("../middleware/validate");

const router = express.Router();

router.get("/", authMiddleware.optionalAuth, vacancyController.getAllVacancies);
router.get("/:id", authMiddleware.optionalAuth, vacancyController.getVacancyById);

router.post(
  "/",
  authMiddleware,
  requireRole("employer", "admin"),
  validateBody({
    title: { required: true, minLength: 2, maxLength: 140 },
    companyName: { required: true, minLength: 2, maxLength: 120 },
    salaryFrom: { number: true },
    salaryTo: { number: true },
  }),
  vacancyController.createVacancy,
);

router.put(
  "/:id",
  authMiddleware,
  requireRole("employer", "admin"),
  validateBody({
    title: { minLength: 2, maxLength: 140 },
    companyName: { minLength: 2, maxLength: 120 },
    salaryFrom: { number: true },
    salaryTo: { number: true },
  }),
  vacancyController.updateVacancy,
);

router.delete(
  "/:id",
  authMiddleware,
  requireRole("employer", "admin"),
  vacancyController.deleteVacancy,
);

router.post(
  "/:id/responses",
  authMiddleware,
  requireRole("employee", "admin"),
  vacancyController.applyToVacancy,
);

router.patch(
  "/:id/responses/:responseId",
  authMiddleware,
  requireRole("employer", "admin"),
  vacancyController.updateResponseStatus,
);

module.exports = router;
