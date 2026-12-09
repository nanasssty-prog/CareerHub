const Post = require("../models/mongo/post");
const { User } = require("../models/postgres");

function normalizeTags(tags) {
  if (Array.isArray(tags)) {
    return tags
      .map((t) => String(t).trim().replace(/^#/, ""))
      .filter(Boolean)
      .slice(0, 8);
  }
  if (typeof tags === "string") {
    return tags
      .split(",")
      .map((t) => t.trim().replace(/^#/, ""))
      .filter(Boolean)
      .slice(0, 8);
  }
  return [];
}

exports.getPosts = async (req, res, next) => {
  try {
    const { tag, search } = req.query;
    const query = {};

    if (tag && tag.trim()) {
      query.tags = { $regex: `^${tag.trim()}$`, $options: "i" };
    }

    if (search && search.trim()) {
      const regex = { $regex: search.trim(), $options: "i" };
      query.$or = [
        { content: regex },
        { authorName: regex },
        { tags: regex },
      ];
    }

    const posts = await Post.find(query).sort({ createdAt: -1 }).limit(50);
    return res.json(posts);
  } catch (error) {
    return next(error);
  }
};

exports.createPost = async (req, res, next) => {
  try {
    const { content, tags = [] } = req.body;
    const user = await User.findByPk(req.user.id);

    const post = await Post.create({
      authorId: req.user.id,
      authorName: user?.fullName || req.user.fullName || "Участник",
      authorHeadline:
        user?.headline ||
        (user?.role === "employer"
          ? `Работодатель${user.company ? ` • ${user.company}` : ""}`
          : "Специалист CareerHub"),
      authorRole: user?.role || req.user.role,
      content: String(content).trim(),
      tags: normalizeTags(tags),
      likes: [],
      comments: [],
    });

    return res.status(201).json(post);
  } catch (error) {
    return next(error);
  }
};

exports.toggleLike = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ error: "Публикация не найдена." });
    }

    const userId = req.user.id;
    const idx = post.likes.indexOf(userId);
    if (idx === -1) {
      post.likes.push(userId);
    } else {
      post.likes.splice(idx, 1);
    }

    await post.save();
    return res.json(post);
  } catch (error) {
    return next(error);
  }
};

exports.addComment = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ error: "Публикация не найдена." });
    }

    const user = await User.findByPk(req.user.id);
    post.comments.push({
      authorId: req.user.id,
      authorName: user?.fullName || req.user.fullName || "Участник",
      authorRole: user?.role || req.user.role,
      text: String(req.body.text).trim(),
    });

    await post.save();
    return res.status(201).json(post);
  } catch (error) {
    return next(error);
  }
};

exports.deletePost = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ error: "Публикация не найдена." });
    }

    if (post.authorId !== req.user.id && req.user.role !== "admin") {
      return res
        .status(403)
        .json({ error: "Удалять публикацию может только её автор или администратор." });
    }

    await post.deleteOne();
    return res.json({ message: "Публикация удалена." });
  } catch (error) {
    return next(error);
  }
};
