const express = require("express");
const userController = require("../controllers/userController");
const authMiddleware = require("../middleware/auth");
const { validateBody } = require("../middleware/validate");

const router = express.Router();

router.get("/", userController.listUsers);

router.put(
  "/me",
  authMiddleware,
  validateBody({
    fullName: { minLength: 2, maxLength: 100 },
    headline: { maxLength: 160 },
    company: { maxLength: 120 },
    location: { maxLength: 120 },
  }),
  userController.updateMyProfile,
);

router.get("/:id", userController.getUserProfile);

module.exports = router;
