import Chat from "../components/Chat";

export default function ChatPage() {
  return (
    <div className="container py-4">
      <div className="mb-3">
        <h2 className="h4 fw-bold mb-0">Профессиональный онлайн-чат</h2>
      </div>
      <Chat />
    </div>
  );
}
