import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { useAuth } from "../context/AuthContext";
import { useLocalStorage } from "../hooks/useLocalStorage";
import RoleBadge from "./RoleBadge";
import styles from "../styles/Layout.module.css";

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || window.location.origin;

const ROOMS = [
  { id: "general", label: "Общий нетворкинг", desc: "Знакомства и карьерные новости" },
  { id: "vacancies", label: "Вопросы по вакансиям", desc: "Общение с HR и работодателями" },
  { id: "interviews", label: "Подготовка к интервью", desc: "Разбор задач и советы" },
  { id: "tech", label: "Технологии и стек", desc: "React, Node.js, PostgreSQL, MongoDB" },
];

export default function Chat() {
  const { user, token } = useAuth();
  const [room, setRoom] = useLocalStorage("careerhub_chat_room", "general");
  const [isConnected, setIsConnected] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState("");
  const socketRef = useRef(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    const socket = io(SOCKET_URL, {
      auth: { token },
      transports: ["websocket", "polling"],
    });
    socketRef.current = socket;

    const handleConnect = () => {
      setIsConnected(true);
      socket.emit("join_room", { room, username: user?.fullName });
    };

    const handleDisconnect = () => setIsConnected(false);

    const handleRoomHistory = ({ room: historyRoom, messages: historyMessages }) => {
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

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("room_history", handleRoomHistory);
      socket.off("chat_message", handleChatMessage);
      socket.disconnect();
    };
  }, [token, room, user?.fullName]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = (e) => {
    e.preventDefault();
    const trimmed = inputText.trim();
    if (!trimmed || !socketRef.current) return;

    socketRef.current.emit("chat_message", {
      room,
      sender: user?.fullName,
      text: trimmed,
    });
    setInputText("");
  };

  const activeRoomObj = ROOMS.find((r) => r.id === room) || ROOMS[0];

  return (
    <div className={styles.chatGrid}>
      <aside className="ch-card p-3">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h5 className="fw-bold mb-0">Комнаты</h5>
          <span
            className={`badge ${isConnected ? "bg-success-subtle text-success-emphasis" : "bg-danger-subtle text-danger-emphasis"}`}
          >
            {isConnected ? "● Онлайн" : "○ Офлайн"}
          </span>
        </div>

        <div className="d-flex flex-column gap-2">
          {ROOMS.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRoom(r.id)}
              className={`btn text-start p-2 border ${
                room === r.id
                  ? "bg-primary-subtle border-primary text-primary-emphasis"
                  : "bg-white text-dark"
              }`}
            >
              <div className="fw-semibold small">{r.label}</div>
              <div className="text-muted" style={{ fontSize: "0.75rem" }}>
                {r.desc}
              </div>
            </button>
          ))}
        </div>

        <div className="mt-3 pt-3 border-top small text-muted">
          Вы вошли как:{" "}
          <div className="fw-semibold text-dark mt-1">{user?.fullName}</div>
          <div className="mt-1">
            <RoleBadge role={user?.role} />
          </div>
        </div>
      </aside>

      <section className="ch-card p-3 d-flex flex-column">
        <div className="pb-2 mb-3 border-bottom d-flex justify-content-between align-items-center flex-wrap gap-2">
          <div>
            <h5 className="fw-bold mb-0">{activeRoomObj.label}</h5>
            <div className="small text-muted">{activeRoomObj.desc}</div>
          </div>
        </div>

        <div className={`${styles.messagesBox} mb-3`}>
          {messages.length === 0 ? (
            <div className="text-muted text-center my-auto small">
              Сообщений в этой комнате пока нет. Напишите первым!
            </div>
          ) : (
            messages.map((m) =>
              m.isSystem ? (
                <div
                  key={m._id || `${m.createdAt}-${m.text}`}
                  className="text-center text-muted fst-italic small"
                >
                  {m.text}
                </div>
              ) : (
                <div
                  key={m._id || `${m.createdAt}-${m.sender}-${m.text}`}
                  className={`p-2 px-3 rounded border ${
                    m.senderId === user?.id
                      ? "bg-primary-subtle border-primary-subtle align-self-end"
                      : "bg-white align-self-start"
                  }`}
                  style={{ maxWidth: "82%" }}
                >
                  <div className="d-flex align-items-center gap-2 mb-1">
                    <span className="small fw-bold text-dark">{m.sender}</span>
                    {m.senderRole && <RoleBadge role={m.senderRole} />}
                  </div>
                  <div className="small">{m.text}</div>
                </div>
              ),
            )
          )}
          <div ref={bottomRef} />
        </div>

        <form onSubmit={handleSend} className="d-flex gap-2">
          <input
            type="text"
            className="form-control"
            placeholder="Напишите сообщение..."
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
          />
          <button
            type="submit"
            className="btn btn-ch-primary px-4"
            disabled={!isConnected}
          >
            Отправить
          </button>
        </form>
      </section>
    </div>
  );
}

