const http = require("http");
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const { Server } = require("socket.io");

const app = express();
require("dotenv").config();
const JWT_SECRET = process.env.JWT_SECRET;
const PORT = process.env.PORT || 3000;

const Message = require("./models/message");

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("Успешное подключение к MongoDB Atlas!"))
  .catch((err) => console.error("Ошибка подключения к MongoDB:", err));

const authRoutes = require("./routes/auth");
const authMiddleware = require("./middleware/auth");

const resumesRouter = require("./routes/resumes");
const vacanciesRouter = require("./routes/vacancies");

app.use("/auth", authRoutes);
app.use("/resumes", resumesRouter);
app.use("/vacancies", vacanciesRouter);

app.get("/profile", authMiddleware, (req, res) => {
  res.json({
    message: "Успешный доступ к защищенному маршруту",
    user: req.user,
  });
});

app.get("/health", (req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  res.status(dbReady ? 200 : 503).json({
    status: dbReady ? "ok" : "degraded",
    dbConnected: dbReady,
  });
});

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
  },
});

io.on("connection", (socket) => {
  console.log("Пользователь соединен:", socket.id);

  socket.on("join_room", async ({ room, username }) => {
    try {
      if (!room) return;

      const userName =
        (username || "").trim() || `Гость_${socket.id.slice(0, 4)}`;
      socket.data.username = userName;

      for (const currentRoom of socket.rooms) {
        if (currentRoom !== socket.id && currentRoom !== room) {
          socket.leave(currentRoom);
          const leaveMsg = await Message.create({
            room: currentRoom,
            sender: "Система",
            text: `${userName} покинул комнату`,
            isSystem: true,
          });
          io.to(currentRoom).emit("chat_message", leaveMsg);
        }
      }

      socket.join(room);

      const history = await Message.find({ room })
        .sort({ createdAt: 1 })
        .limit(50);

      socket.emit("room_history", { room, messages: history });

      const joinMsg = await Message.create({
        room,
        sender: "Система",
        text: `${userName} подключился к комнате`,
        isSystem: true,
      });
      io.to(room).emit("chat_message", joinMsg);
    } catch (err) {
      console.error("Ошибка при входе в комнату:", err);
    }
  });

  socket.on("chat_message", async ({ room, sender, text }) => {
    try {
      const cleanText = (text || "").trim();
      if (!room || !cleanText) return;

      const userName =
        (sender || "").trim() ||
        socket.data.username ||
        `Гость_${socket.id.slice(0, 4)}`;

      const savedMessage = await Message.create({
        room,
        sender: userName,
        text: cleanText,
        isSystem: false,
      });

      io.to(room).emit("chat_message", savedMessage);
    } catch (err) {
      console.error("Ошибка при сохранении сообщения:", err);
    }
  });

  socket.on("disconnect", async () => {
    console.log("Пользователь отключен:", socket.id);
    const userName = socket.data.username || `Гость_${socket.id.slice(0, 4)}`;

    for (const room of socket.rooms) {
      if (room !== socket.id) {
        try {
          const disconnectMsg = await Message.create({
            room,
            sender: "Система",
            text: `${userName} отключился`,
            isSystem: true,
          });
          io.to(room).emit("chat_message", disconnectMsg);
        } catch (err) {
          console.error("Ошибка при уведомлении об отключении:", err);
        }
      }
    }
  });
});

app.use((err, req, res, next) => {
  console.error("Глобальный перехват ошибки:", err.stack);

  res.status(500).json({
    success: false,
    error: "На сервере произошла внутренняя ошибка",
    message: err.message,
  });
});

server.listen(PORT, () =>
  console.log("Сервер запущен на http://localhost:${PORT}"),
);
