const express = require("express");
const adminController = require("../controllers/adminController");
const authMiddleware = require("../middleware/auth");
const isAdmin = require("../middleware/isAdmin");

const router = express.Router();

router.use(authMiddleware, isAdmin);

router.get("/stats", adminController.getStats);
router.get("/users", adminController.getUsers);
router.patch("/users/:id/role", adminController.updateUserRole);
router.delete("/users/:id", adminController.deleteUser);

module.exports = router;
