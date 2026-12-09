const express = require("express");
const postController = require("../controllers/postController");
const authMiddleware = require("../middleware/auth");
const { validateBody } = require("../middleware/validate");

const router = express.Router();

router.get("/", postController.getPosts);

router.post(
  "/",
  authMiddleware,
  validateBody({
    content: { required: true, minLength: 3, maxLength: 2000 },
  }),
  postController.createPost,
);

router.post("/:id/like", authMiddleware, postController.toggleLike);

router.post(
  "/:id/comments",
  authMiddleware,
  validateBody({
    text: { required: true, minLength: 1, maxLength: 600 },
  }),
  postController.addComment,
);

router.delete("/:id", authMiddleware, postController.deletePost);

module.exports = router;
