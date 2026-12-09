require("dotenv").config();

const http = require("http");
const { Server } = require("socket.io");
const app = require("./app");
const { connectDatabases } = require("./config/db");
const { attachChatSocket } = require("./socket/chatSocket");

const PORT = Number(process.env.PORT || 3000);

async function bootstrap() {
  try {
    await connectDatabases();

    const server = http.createServer(app);
    const io = new Server(server, {
      cors: {
        origin: process.env.CORS_ORIGIN
          ? process.env.CORS_ORIGIN.split(",").map((s) => s.trim())
          : "*",
      },
    });

    attachChatSocket(io);

    server.listen(PORT, () => {
      console.log(`CareerHub API и Socket.IO запущены на http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("Критическая ошибка запуска сервера:", err);
    process.exit(1);
  }
}

bootstrap();
