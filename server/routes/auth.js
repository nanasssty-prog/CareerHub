const express = require("express");
const authController = require("../controllers/authController");
const authMiddleware = require("../middleware/auth");
const { validateBody } = require("../middleware/validate");

const router = express.Router();

router.post(
  "/register",
  validateBody({
    email: { required: true, email: true },
    password: { required: true, minLength: 6 },
    fullName: { required: true, minLength: 2, maxLength: 100 },
    role: { enum: ["employee", "employer"] },
  }),
  authController.register,
);

router.post(
  "/login",
  validateBody({
    email: { required: true, email: true },
    password: { required: true },
  }),
  authController.login,
);

router.get("/me", authMiddleware, authController.getMe);

module.exports = router;
