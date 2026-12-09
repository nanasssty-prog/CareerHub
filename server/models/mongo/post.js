const mongoose = require("mongoose");

const commentSchema = new mongoose.Schema(
  {
    authorId: { type: Number, required: true },
    authorName: { type: String, required: true, trim: true },
    authorRole: { type: String, default: "employee" },
    text: { type: String, required: true, trim: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true },
);

const postSchema = new mongoose.Schema(
  {
    authorId: { type: Number, required: true, index: true },
    authorName: { type: String, required: true, trim: true },
    authorHeadline: { type: String, default: "" },
    authorRole: { type: String, default: "employee" },
    content: { type: String, required: true, trim: true },
    tags: { type: [String], default: [] },
    likes: { type: [Number], default: [] },
    comments: [commentSchema],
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
  },
);

module.exports = mongoose.models.Post || mongoose.model("Post", postSchema);
