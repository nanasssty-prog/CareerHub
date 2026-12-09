import { useEffect, useState, useCallback } from "react";
import {
  fetchAdminStats,
  fetchAdminUsers,
  updateAdminUserRole,
  deleteAdminUser,
  fetchVacancies,
  deleteVacancy,
  fetchPosts,
  deletePost,
} from "../api/client";
import { useAuth } from "../context/AuthContext";
import RoleBadge from "../components/RoleBadge";
import styles from "../styles/Layout.module.css";

export default function AdminPage() {
  const { user: currentUser } = useAuth();
  const [tab, setTab] = useState("users");
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [vacancies, setVacancies] = useState([]);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const loadAll = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const [statsRes, usersRes, vacRes, postsRes] = await Promise.all([
        fetchAdminStats(),
        fetchAdminUsers(),
        fetchVacancies(),
        fetchPosts(),
      ]);
      setStats(statsRes.data);
      setUsers(usersRes.data || []);
      setVacancies(vacRes.data || []);
      setPosts(postsRes.data || []);
    } catch (err) {
      setError(
        err.response?.data?.error || "Ошибка загрузки данных панели администратора.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchAdminStats(),
      fetchAdminUsers(),
      fetchVacancies(),
      fetchPosts(),
    ])
      .then(([statsRes, usersRes, vacRes, postsRes]) => {
        if (!active) return;
        setStats(statsRes.data);
        setUsers(usersRes.data || []);
        setVacancies(vacRes.data || []);
        setPosts(postsRes.data || []);
      })
      .catch((err) => {
        if (active) {
          setError(
            err.response?.data?.error ||
              "Ошибка загрузки данных панели администратора.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleRoleChange = async (userId, newRole) => {
    try {
      setError("");
      const res = await updateAdminUserRole(userId, newRole);
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? res.data.user : u)),
      );
      setNotice("Роль пользователя обновлена.");
    } catch (err) {
      setError(err.response?.data?.error || "Не удалось изменить роль.");
    }
  };

  const handleDeleteUser = async (userId, email) => {
    if (!window.confirm(`Удалить пользователя ${email}?`)) return;
    try {
      setError("");
      await deleteAdminUser(userId);
      setUsers((prev) => prev.filter((u) => u.id !== userId));
      setNotice(`Пользователь ${email} удалён.`);
      loadAll();
    } catch (err) {
      setError(err.response?.data?.error || "Не удалось удалить пользователя.");
    }
  };

  const handleDeleteVacancy = async (id) => {
    if (!window.confirm("Удалить вакансию при модерации?")) return;
    try {
      await deleteVacancy(id);
      setVacancies((prev) => prev.filter((v) => v.id !== id));
      setNotice("Вакансия удалена.");
      loadAll();
    } catch {
      setError("Ошибка удаления вакансии.");
    }
  };

  const handleDeletePost = async (id) => {
    if (!window.confirm("Удалить публикацию при модерации?")) return;
    try {
      await deletePost(id);
      setPosts((prev) => prev.filter((p) => p.id !== id));
      setNotice("Публикация удалена.");
      loadAll();
    } catch {
      setError("Ошибка удаления публикации.");
    }
  };

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-primary" role="status" />
      </div>
    );
  }

  return (
    <div className="container py-4">
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <div>
          <h2 className="h4 fw-bold mb-0">Панель администратора CareerHub</h2>
        </div>
        <button
          type="button"
          className="btn btn-sm btn-outline-secondary"
          onClick={loadAll}
        >
          Обновить данные
        </button>
      </div>

      {notice && (
        <div className="alert alert-success alert-dismissible fade show py-2 small">
          {notice}
          <button type="button" className="btn-close" onClick={() => setNotice("")} />
        </div>
      )}
      {error && (
        <div className="alert alert-danger alert-dismissible fade show py-2 small">
          {error}
          <button type="button" className="btn-close" onClick={() => setError("")} />
        </div>
      )}

      {stats && (
        <div className={`${styles.statsGrid} mb-4`}>
          <div className="ch-card p-3 border-start border-4 border-primary">
            <div className="small text-muted">Пользователи (PostgreSQL)</div>
            <div className="fs-3 fw-bold text-primary">{stats.postgres.users}</div>
          </div>
          <div className="ch-card p-3 border-start border-4 border-info">
            <div className="small text-muted">Резюме (PostgreSQL)</div>
            <div className="fs-3 fw-bold text-info">{stats.postgres.resumes}</div>
          </div>
          <div className="ch-card p-3 border-start border-4 border-secondary">
            <div className="small text-muted">Контакты (PostgreSQL)</div>
            <div className="fs-3 fw-bold">{stats.postgres.connections}</div>
          </div>
          <div className="ch-card p-3 border-start border-4 border-success">
            <div className="small text-muted">Вакансии (MongoDB)</div>
            <div className="fs-3 fw-bold text-success">{stats.mongodb.vacancies}</div>
          </div>
          <div className="ch-card p-3 border-start border-4 border-warning">
            <div className="small text-muted">Публикации (MongoDB)</div>
            <div className="fs-3 fw-bold text-warning">{stats.mongodb.posts}</div>
          </div>
          <div className="ch-card p-3 border-start border-4 border-danger">
            <div className="small text-muted">Сообщения чата (MongoDB)</div>
            <div className="fs-3 fw-bold text-danger">{stats.mongodb.messages}</div>
          </div>
        </div>
      )}

      <ul className="nav nav-tabs mb-3">
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link ${tab === "users" ? "active fw-semibold" : ""}`}
            onClick={() => setTab("users")}
          >
            Пользователи ({users.length})
          </button>
        </li>
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link ${tab === "vacancies" ? "active fw-semibold" : ""}`}
            onClick={() => setTab("vacancies")}
          >
            Модерация вакансий ({vacancies.length})
          </button>
        </li>
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link ${tab === "posts" ? "active fw-semibold" : ""}`}
            onClick={() => setTab("posts")}
          >
            Модерация постов ({posts.length})
          </button>
        </li>
      </ul>

      <div className="ch-card p-3 table-responsive">
        {tab === "users" && (
          <table className="table table-hover align-middle mb-0 small">
            <thead>
              <tr>
                <th>ID</th>
                <th>Пользователь</th>
                <th>Email</th>
                <th>Текущая роль</th>
                <th>Сменить роль</th>
                <th className="text-end">Действие</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>{u.id}</td>
                  <td>
                    <div className="fw-semibold">{u.fullName}</div>
                    <div className="text-muted">{u.headline || u.location}</div>
                  </td>
                  <td>{u.email}</td>
                  <td>
                    <RoleBadge role={u.role} />
                  </td>
                  <td>
                    <select
                      className="form-select form-select-sm"
                      style={{ maxWidth: "160px" }}
                      value={u.role}
                      disabled={u.id === currentUser?.id}
                      onChange={(e) => handleRoleChange(u.id, e.target.value)}
                    >
                      <option value="employee">employee</option>
                      <option value="employer">employer</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td className="text-end">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger"
                      disabled={u.id === currentUser?.id}
                      onClick={() => handleDeleteUser(u.id, u.email)}
                    >
                      Удалить
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {tab === "vacancies" && (
          <table className="table table-hover align-middle mb-0 small">
            <thead>
              <tr>
                <th>Должность</th>
                <th>Компания</th>
                <th>Зарплата</th>
                <th>Отклики</th>
                <th className="text-end">Модерация</th>
              </tr>
            </thead>
            <tbody>
              {vacancies.map((v) => (
                <tr key={v.id}>
                  <td className="fw-semibold">{v.title}</td>
                  <td>{v.companyName}</td>
                  <td>
                    {v.salaryFrom || 0}$ – {v.salaryTo || "∞"}$
                  </td>
                  <td>{(v.responses || []).length}</td>
                  <td className="text-end">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger"
                      onClick={() => handleDeleteVacancy(v.id)}
                    >
                      Удалить
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {tab === "posts" && (
          <table className="table table-hover align-middle mb-0 small">
            <thead>
              <tr>
                <th>Автор</th>
                <th>Текст публикации</th>
                <th>Лайки / Комм.</th>
                <th className="text-end">Модерация</th>
              </tr>
            </thead>
            <tbody>
              {posts.map((p) => (
                <tr key={p.id}>
                  <td className="fw-semibold">{p.authorName}</td>
                  <td style={{ maxWidth: "460px" }}>{p.content}</td>
                  <td>
                    👍 {(p.likes || []).length} • 💬 {(p.comments || []).length}
                  </td>
                  <td className="text-end">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger"
                      onClick={() => handleDeletePost(p.id)}
                    >
                      Удалить
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

