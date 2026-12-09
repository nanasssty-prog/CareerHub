import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  fetchPosts,
  createPost,
  togglePostLike,
  addPostComment,
  deletePost,
  fetchUsers,
  fetchConnections,
  sendConnectionRequest,
} from "../api/client";
import { useAuth } from "../context/AuthContext";
import RoleBadge from "../components/RoleBadge";
import { getInitials } from "../utils/format";
import styles from "../styles/Layout.module.css";

export default function FeedPage() {
  const { user, isAuthenticated, isAdmin } = useAuth();
  const navigate = useNavigate();

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTag, setActiveTag] = useState("");
  const [content, setContent] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [commentDrafts, setCommentDrafts] = useState({});
  const [error, setError] = useState("");

  const [people, setPeople] = useState([]);
  const [connections, setConnections] = useState([]);
  const [connNotice, setConnNotice] = useState("");

  useEffect(() => {
    let active = true;
    fetchPosts(activeTag ? { tag: activeTag } : {})
      .then((res) => {
        if (active) setPosts(res.data || []);
      })
      .catch(() => {
        if (active) setError("Не удалось загрузить ленту публикаций.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeTag]);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchUsers(),
      isAuthenticated ? fetchConnections() : Promise.resolve({ data: [] }),
    ])
      .then(([usersRes, connRes]) => {
        if (!active) return;
        setPeople(usersRes.data || []);
        setConnections(connRes.data || []);
      })
      .catch(() => {
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const handleCreatePost = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;
    setError("");
    try {
      const res = await createPost({
        content: content.trim(),
        tags: tagsInput,
      });
      setPosts((prev) => [res.data, ...prev]);
      setContent("");
      setTagsInput("");
    } catch (err) {
      setError(err.response?.data?.error || "Ошибка публикации поста.");
    }
  };

  const handleLike = async (postId) => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    try {
      const res = await togglePostLike(postId);
      setPosts((prev) => prev.map((p) => (p.id === postId ? res.data : p)));
    } catch {
      setError("Не удалось обновить отметку «Нравится».");
    }
  };

  const handleAddComment = async (e, postId) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    const text = (commentDrafts[postId] || "").trim();
    if (!text) return;

    try {
      const res = await addPostComment(postId, text);
      setPosts((prev) => prev.map((p) => (p.id === postId ? res.data : p)));
      setCommentDrafts((prev) => ({ ...prev, [postId]: "" }));
    } catch {
      setError("Не удалось добавить комментарий.");
    }
  };

  const handleDeletePost = async (postId) => {
    if (!window.confirm("Удалить публикацию?")) return;
    try {
      await deletePost(postId);
      setPosts((prev) => prev.filter((p) => p.id !== postId));
    } catch {
      setError("Не удалось удалить публикацию.");
    }
  };

  const getConnectionStatus = (targetUserId) => {
    const found = connections.find(
      (c) =>
        (c.requesterId === user?.id && c.recipientId === targetUserId) ||
        (c.recipientId === user?.id && c.requesterId === targetUserId),
    );
    return found ? found.status : null;
  };

  const handleConnect = async (targetUserId) => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    try {
      const res = await sendConnectionRequest(targetUserId);
      setConnections((prev) => [res.data, ...prev]);
      setConnNotice("Запрос на установление контакта отправлен!");
      setTimeout(() => setConnNotice(""), 3000);
    } catch (err) {
      setConnNotice(err.response?.data?.error || "Не удалось отправить запрос.");
    }
  };

  const acceptedCount = connections.filter((c) => c.status === "accepted").length;
  const suggestedPeople = people
    .filter((p) => !user || p.id !== user.id)
    .slice(0, 4);

  return (
    <div className="container py-4">
      <div className={styles.feedGrid}>
        <aside className="ch-card overflow-hidden">
          <div className={styles.profileBanner} />
          <div className="p-3 text-center" style={{ marginTop: "-36px" }}>
            {isAuthenticated ? (
              <>
                <div className="ch-avatar ch-avatar-lg mx-auto border border-3 border-white shadow-sm">
                  {getInitials(user.fullName)}
                </div>
                <h5 className="fw-bold mt-2 mb-1">{user.fullName}</h5>
                <div className="mb-2">
                  <RoleBadge role={user.role} />
                </div>
                <p className="small text-muted mb-2">
                  {user.headline || "Заполните специализацию в профиле"}
                </p>
                {user.location && (
                  <div className="small text-secondary mb-3">{user.location}</div>
                )}
                <div className="border-top pt-2 d-flex justify-content-between small">
                  <span className="text-muted">Контакты в сети</span>
                  <strong className="text-primary">{acceptedCount}</strong>
                </div>
                <div className="d-grid gap-2 mt-3">
                  <Link to="/profile" className="btn btn-sm btn-ch-outline">
                    Открыть профиль
                  </Link>
                  <Link to="/chat" className="btn btn-sm btn-outline-secondary">
                    Перейти в чат
                  </Link>
                </div>
              </>
            ) : (
              <>
                <div
                  className="ch-avatar ch-avatar-lg mx-auto border border-3 border-white shadow-sm"
                  style={{ fontSize: "1.05rem" }}
                >
                  CHub
                </div>
                <h5 className="fw-bold mt-2 mb-1">CareerHub</h5>
                <p className="small text-muted mb-0">
                  Профессиональная социальная сеть: резюме, вакансии, контакты и живой чат.
                </p>
              </>
            )}
          </div>
        </aside>

        <main>
          {isAuthenticated ? (
            <div className="ch-card p-3 mb-3">
              <form onSubmit={handleCreatePost}>
                <textarea
                  className="form-control mb-2"
                  rows={3}
                  placeholder="Поделитесь новостью, карьерным опытом или открытой позицией..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  required
                />
                <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    style={{ maxWidth: "300px" }}
                    placeholder="Теги через запятую (React, вакансии)"
                    value={tagsInput}
                    onChange={(e) => setTagsInput(e.target.value)}
                  />
                  <button type="submit" className="btn btn-sm btn-ch-primary px-4">
                    Опубликовать
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="bg-white border border-primary rounded-3 p-3 d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
              <span className="small text-primary fw-medium">
                Вы просматриваете публичную ленту как <strong>Гость</strong>. Выполните вход, чтобы публиковать посты, ставить лайки и общаться.
              </span>
              <Link to="/login" className="btn btn-sm btn-ch-outline px-3">
                Вход
              </Link>
            </div>
          )}

          {activeTag && (
            <div className="d-flex align-items-center gap-2 mb-3">
              <span className="small text-muted">Фильтр по тегу:</span>
              <span className="badge bg-primary">#{activeTag}</span>
              <button
                type="button"
                className="btn btn-link btn-sm p-0 text-decoration-none"
                onClick={() => setActiveTag("")}
              >
                Сбросить
              </button>
            </div>
          )}

          {error && <div className="alert alert-danger py-2 small">{error}</div>}

          {loading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary" role="status" />
            </div>
          ) : posts.length === 0 ? (
            <div className="ch-card p-4 text-center text-muted">
              Публикаций пока нет.
            </div>
          ) : (
            <div className="d-flex flex-column gap-3">
              {posts.map((post) => {
                const likedByMe = user && (post.likes || []).includes(user.id);
                const canDelete = user && (post.authorId === user.id || isAdmin);
                return (
                  <article key={post.id} className="ch-card p-3">
                    <div className="d-flex justify-content-between align-items-start gap-2">
                      <div className="d-flex align-items-center gap-2">
                        <div className="ch-avatar">{getInitials(post.authorName)}</div>
                        <div>
                          <div className="d-flex align-items-center gap-2 flex-wrap">
                            <strong className="small">{post.authorName}</strong>
                            <RoleBadge role={post.authorRole} />
                          </div>
                          <div className="text-muted" style={{ fontSize: "0.78rem" }}>
                            {post.authorHeadline}
                          </div>
                        </div>
                      </div>
                      {canDelete && (
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger py-0 px-2"
                          onClick={() => handleDeletePost(post.id)}
                          title="Удалить публикацию"
                        >
                          ×
                        </button>
                      )}
                    </div>

                    <p className="mt-3 mb-2" style={{ whiteSpace: "pre-line" }}>
                      {post.content}
                    </p>

                    {post.tags?.length > 0 && (
                      <div className="d-flex flex-wrap gap-1 mb-3">
                        {post.tags.map((tag) => (
                          <button
                            key={`${post.id}-${tag}`}
                            type="button"
                            className="ch-tag"
                            onClick={() => setActiveTag(tag)}
                          >
                            #{tag}
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="d-flex align-items-center gap-3 pt-2 border-top small">
                      <button
                        type="button"
                        className={`btn btn-sm ${likedByMe ? "btn-primary" : "btn-outline-secondary"}`}
                        onClick={() => handleLike(post.id)}
                      >
                        👍 Нравится ({(post.likes || []).length})
                      </button>
                      <span className="text-muted">
                        💬 Комментарии ({(post.comments || []).length})
                      </span>
                    </div>

                    <div className="mt-3 pt-2 border-top">
                      {(post.comments || []).map((c) => (
                        <div
                          key={c._id}
                          className="bg-light rounded p-2 mb-2 small"
                        >
                          <strong className="me-2">{c.authorName}</strong>
                          <span>{c.text}</span>
                        </div>
                      ))}

                      <form
                        onSubmit={(e) => handleAddComment(e, post.id)}
                        className="d-flex gap-2 mt-2"
                      >
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          placeholder={
                            isAuthenticated
                              ? "Написать комментарий..."
                              : "Войдите, чтобы комментировать..."
                          }
                          value={commentDrafts[post.id] || ""}
                          onChange={(e) =>
                            setCommentDrafts((prev) => ({
                              ...prev,
                              [post.id]: e.target.value,
                            }))
                          }
                        />
                        <button
                          type="submit"
                          className="btn btn-sm btn-ch-outline"
                        >
                          Отправить
                        </button>
                      </form>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </main>

        <aside className="ch-card p-3">
          <h6 className="fw-bold mb-3">Расширьте сеть контактов</h6>

          {connNotice && (
            <div className="alert alert-info py-1 px-2 small">{connNotice}</div>
          )}

          <div className="d-flex flex-column gap-3">
            {suggestedPeople.map((person) => {
              const status = getConnectionStatus(person.id);
              return (
                <div key={person.id} className="d-flex align-items-start gap-2">
                  <div
                    className="ch-avatar"
                    style={{ width: 38, height: 38, fontSize: "0.85rem" }}
                  >
                    {getInitials(person.fullName)}
                  </div>
                  <div className="flex-grow-1 lh-sm">
                    <div className="small fw-semibold">{person.fullName}</div>
                    <div className="text-muted" style={{ fontSize: "0.75rem" }}>
                      {person.headline || person.company || person.location}
                    </div>
                    <div className="mt-1">
                      {status === "accepted" ? (
                        <span className="badge bg-success-subtle text-success-emphasis">
                          ✓ В контактах
                        </span>
                      ) : status === "pending" ? (
                        <span className="badge bg-warning-subtle text-warning-emphasis">
                          Запрос отправлен
                        </span>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-sm btn-ch-outline py-0 px-2"
                          style={{ fontSize: "0.75rem" }}
                          onClick={() => handleConnect(person.id)}
                        >
                          + В контакты
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
}

