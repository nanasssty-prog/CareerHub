const express = require("express");
const connectionController = require("../controllers/connectionController");
const authMiddleware = require("../middleware/auth");

const router = express.Router();

router.use(authMiddleware);

router.get("/", connectionController.getMyConnections);
router.post("/", connectionController.sendConnectionRequest);
router.patch("/:id/accept", connectionController.acceptConnection);
router.delete("/:id", connectionController.removeConnection);

module.exports = router;
