import React, { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";

const SOCKET_URL = "http://localhost:3000";

const ROOMS = [
  { id: "general", label: "Общий чат" },
  { id: "vacancies", label: "Вопросы по вакансиям" },
  { id: "interviews", label: "Подготовка к собеседованиям" },
];

export default function Chat() {
  const [socket] = useState(() => io(SOCKET_URL, { autoConnect: false }));
  const [isConnected, setIsConnected] = useState(false);
  const [room, setRoom] = useState("general");
  const [nameInput, setNameInput] = useState("");
  const [username, setUsername] = useState("");
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState("");

  const usernameRef = useRef("");

  useEffect(() => {
    usernameRef.current = username;
  }, [username]);

  const applyName = () => {
    setUsername(nameInput.trim());
  };

  useEffect(() => {
    const handleConnect = () => {
      setIsConnected(true);
      socket.emit("join_room", { room, username: usernameRef.current });
    };

    const handleDisconnect = () => {
      setIsConnected(false);
    };

    const handleRoomHistory = ({
      room: historyRoom,
      messages: historyMessages,
    }) => {
      if (historyRoom === room) {
        setMessages(historyMessages || []);
      }
    };

    const handleChatMessage = (msg) => {
      if (msg.room === room) {
        setMessages((prev) => [...prev, msg]);
      }
    };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("room_history", handleRoomHistory);
    socket.on("chat_message", handleChatMessage);

    if (!socket.connected) {
      socket.connect();
    } else {
      socket.emit("join_room", { room, username: usernameRef.current });
    }

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("room_history", handleRoomHistory);
      socket.off("chat_message", handleChatMessage);
    };
  }, [socket, room]);

  useEffect(() => {
    return () => {
      socket.disconnect();
    };
  }, [socket]);

  const handleSend = (e) => {
    e.preventDefault();
    const trimmed = inputText.trim();
    if (!trimmed) return;

    const currentSender = nameInput.trim() || usernameRef.current || undefined;
    if (nameInput.trim() && nameInput.trim() !== username) {
      setUsername(nameInput.trim());
    }

    socket.emit("chat_message", {
      room,
      sender: currentSender,
      text: trimmed,
    });
    setInputText("");
  };

  return (
    <section
      style={{
        marginTop: "32px",
        padding: "20px",
        border: "1px solid #d1d5db",
        borderRadius: "8px",
        backgroundColor: "#ffffff",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "16px",
        }}
      >
        <h2 style={{ margin: 0 }}>Онлайн-чат CareerHub</h2>
        <span
          style={{
            fontSize: "14px",
            color: isConnected ? "#15803d" : "#b91c1c",
            fontWeight: 600,
          }}
        >
          {isConnected ? "● Подключено" : "○ Отключено"}
        </span>
      </div>

      <div
        style={{
          display: "flex",
          gap: "12px",
          flexWrap: "wrap",
          marginBottom: "14px",
        }}
      >
        <label style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <span>Ваше имя:</span>
          <input
            type="text"
            placeholder="Например, Анна или HR"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            onBlur={applyName}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                applyName();
              }
            }}
            style={{ padding: "6px 10px" }}
          />
        </label>

        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          {ROOMS.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRoom(r.id)}
              style={{
                padding: "6px 12px",
                cursor: "pointer",
                fontWeight: room === r.id ? 700 : 400,
                backgroundColor: room === r.id ? "#dbeafe" : "#f3f4f6",
                border: "1px solid #9ca3af",
                borderRadius: "4px",
              }}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <div
        style={{
          height: "280px",
          overflowY: "auto",
          padding: "12px",
          border: "1px solid #e5e7eb",
          borderRadius: "6px",
          backgroundColor: "#f9fafb",
          marginBottom: "12px",
          display: "flex",
          flexDirection: "column",
          gap: "8px",
        }}
      >
        {messages.length === 0 ? (
          <div style={{ color: "#6b7280" }}>
            Сообщений в этой комнате пока нет. Напишите первым!
          </div>
        ) : (
          messages.map((m) =>
            m.isSystem ? (
              <div
                key={m._id || `${m.createdAt}-${m.text}`}
                style={{
                  textAlign: "center",
                  fontSize: "13px",
                  color: "#4b5563",
                  fontStyle: "italic",
                }}
              >
                {m.text}
              </div>
            ) : (
              <div
                key={m._id || `${m.createdAt}-${m.sender}-${m.text}`}
                style={{
                  padding: "8px 10px",
                  borderRadius: "6px",
                  backgroundColor: "#ffffff",
                  border: "1px solid #e5e7eb",
                }}
              >
                <div
                  style={{
                    fontSize: "12px",
                    color: "#374151",
                    fontWeight: 600,
                  }}
                >
                  {m.sender}
                </div>
                <div style={{ marginTop: "2px" }}>{m.text}</div>
              </div>
            ),
          )
        )}
      </div>

      <form onSubmit={handleSend} style={{ display: "flex", gap: "8px" }}>
        <input
          type="text"
          placeholder="Введите сообщение..."
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          style={{ flex: 1, padding: "8px 10px" }}
        />
        <button
          type="submit"
          style={{ padding: "8px 16px", cursor: "pointer" }}
        >
          Отправить
        </button>
      </form>
    </section>
  );
}
