const jwt = require("jsonwebtoken");
const Message = require("../models/mongo/message");

function attachChatSocket(io) {
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
      return next(new Error("Требуется авторизация для подключения к чату."));
    }
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.data.user = decoded;
      return next();
    } catch {
      return next(new Error("Недействительный или просроченный JWT-токен."));
    }
  });

  io.on("connection", (socket) => {
    socket.on("join_room", async ({ room, username }) => {
      try {
        if (!room) return;

        const userName =
          socket.data.user?.fullName ||
          (username || "").trim() ||
          `Гость_${socket.id.slice(0, 4)}`;
        const userRole = socket.data.user?.role || "employee";
        socket.data.username = userName;
        socket.data.role = userRole;

        for (const currentRoom of socket.rooms) {
          if (currentRoom !== socket.id && currentRoom !== room) {
            socket.leave(currentRoom);
            const leaveMsg = await Message.create({
              room: currentRoom,
              sender: "Система",
              text: `${userName} покинул(а) комнату`,
              isSystem: true,
            });
            io.to(currentRoom).emit("chat_message", leaveMsg);
          }
        }

        socket.join(room);

        const history = await Message.find({ room })
          .sort({ createdAt: -1 })
          .limit(50);

        socket.emit("room_history", {
          room,
          messages: history.reverse(),
        });

        const joinMsg = await Message.create({
          room,
          sender: "Система",
          text: `${userName} подключился(лась) к комнате`,
          isSystem: true,
        });
        io.to(room).emit("chat_message", joinMsg);
      } catch (err) {
        console.error("Ошибка при входе в комнату:", err.message);
      }
    });

    socket.on("chat_message", async ({ room, sender, text }) => {
      try {
        const cleanText = (text || "").trim();
        if (!room || !cleanText) return;

        const userName =
          socket.data.user?.fullName ||
          (sender || "").trim() ||
          socket.data.username ||
          `Гость_${socket.id.slice(0, 4)}`;

        const savedMessage = await Message.create({
          room,
          senderId: socket.data.user?.id || null,
          sender: userName,
          senderRole: socket.data.user?.role || socket.data.role || "employee",
          text: cleanText,
          isSystem: false,
        });

        io.to(room).emit("chat_message", savedMessage);
      } catch (err) {
        console.error("Ошибка при сохранении сообщения:", err.message);
      }
    });

    socket.on("disconnecting", async () => {
      const userName =
        socket.data.username ||
        socket.data.user?.fullName ||
        `Гость_${socket.id.slice(0, 4)}`;

      for (const room of socket.rooms) {
        if (room !== socket.id) {
          try {
            const disconnectMsg = await Message.create({
              room,
              sender: "Система",
              text: `${userName} отключился(лась)`,
              isSystem: true,
            });
            io.to(room).emit("chat_message", disconnectMsg);
          } catch (err) {
            console.error("Ошибка при уведомлении об отключении:", err.message);
          }
        }
      }
    });
  });
}

module.exports = { attachChatSocket };

