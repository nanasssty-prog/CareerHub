const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
  {
    room: {
      type: String,
      required: true,
      index: true,
    },
    senderId: {
      type: Number,
      default: null,
    },
    sender: {
      type: String,
      required: true,
      default: "Пользователь",
    },
    senderRole: {
      type: String,
      default: "employee",
    },
    text: {
      type: String,
      required: true,
    },
    isSystem: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  },
);

module.exports =
  mongoose.models.Message || mongoose.model("Message", messageSchema);
