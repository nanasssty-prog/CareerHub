import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  fetchConnections,
  acceptConnection,
  removeConnection,
  fetchResumes,
  fetchVacancies,
} from "../api/client";
import { useAuth } from "../context/AuthContext";
import RoleBadge from "../components/RoleBadge";
import { getInitials } from "../utils/format";
import styles from "../styles/Layout.module.css";

export default function ProfilePage() {
  const { user, updateProfile, isEmployer, isEmployee } = useAuth();

  const [form, setForm] = useState({
    fullName: user?.fullName || "",
    headline: user?.headline || "",
    company: user?.company || "",
    location: user?.location || "",
    bio: user?.bio || "",
  });
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const [connections, setConnections] = useState([]);
  const [myResumes, setMyResumes] = useState([]);
  const [myVacancies, setMyVacancies] = useState([]);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchConnections(),
      isEmployee ? fetchResumes({ mine: "true" }) : Promise.resolve({ data: [] }),
      isEmployer ? fetchVacancies({ mine: "true" }) : Promise.resolve({ data: [] }),
    ])
      .then(([connRes, resumesRes, vacanciesRes]) => {
        if (!active) return;
        setConnections(connRes.data || []);
        setMyResumes(resumesRes.data || []);
        setMyVacancies(vacanciesRes.data || []);
      })
      .catch(() => {
      });
    return () => {
      active = false;
    };
  }, [isEmployee, isEmployer]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setNotice("");
    setError("");
    try {
      await updateProfile(form);
      setNotice("Профиль успешно обновлён!");
    } catch (err) {
      setError(err.response?.data?.error || "Не удалось обновить профиль.");
    } finally {
      setSaving(false);
    }
  };

  const handleAccept = async (id) => {
    try {
      await acceptConnection(id);
      setConnections((prev) =>
        prev.map((c) => (c.id === id ? { ...c, status: "accepted" } : c)),
      );
    } catch {
      setError("Ошибка при принятии запроса.");
    }
  };

  const handleRemoveConn = async (id) => {
    try {
      await removeConnection(id);
      setConnections((prev) => prev.filter((c) => c.id !== id));
    } catch {
      setError("Ошибка при удалении контакта.");
    }
  };

  const incomingRequests = connections.filter(
    (c) => c.status === "pending" && c.recipientId === user?.id,
  );
  const outgoingRequests = connections.filter(
    (c) => c.status === "pending" && c.requesterId === user?.id,
  );
  const acceptedConnections = connections.filter((c) => c.status === "accepted");

  return (
    <div className="container py-4">
      <div className="row g-4">
        <div className="col-lg-5">
          <div className="ch-card overflow-hidden">
            <div className={styles.profileBanner} />
            <div className="p-4" style={{ marginTop: "-36px" }}>
              <div className="d-flex align-items-end gap-3 mb-3">
                <div className="ch-avatar ch-avatar-lg border border-3 border-white shadow-sm">
                  {getInitials(user?.fullName)}
                </div>
                <div className="pb-1">
                  <h4 className="fw-bold mb-0">{user?.fullName}</h4>
                  <div className="d-flex align-items-center gap-2 mt-1">
                    <RoleBadge role={user?.role} />
                    <span className="small text-muted">{user?.email}</span>
                  </div>
                </div>
              </div>

              {notice && (
                <div className="alert alert-success py-2 small">{notice}</div>
              )}
              {error && (
                <div className="alert alert-danger py-2 small">{error}</div>
              )}

              <form onSubmit={handleSaveProfile} className="d-flex flex-column gap-3">
                <div>
                  <label className="form-label small fw-semibold">Имя и фамилия</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="form-label small fw-semibold">Заголовок / Должность</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.headline}
                    onChange={(e) => setForm({ ...form, headline: e.target.value })}
                  />
                </div>
                <div className="row g-2">
                  <div className="col-6">
                    <label className="form-label small fw-semibold">Компания</label>
                    <input
                      type="text"
                      className="form-control"
                      value={form.company}
                      onChange={(e) => setForm({ ...form, company: e.target.value })}
                    />
                  </div>
                  <div className="col-6">
                    <label className="form-label small fw-semibold">Локация</label>
                    <input
                      type="text"
                      className="form-control"
                      value={form.location}
                      onChange={(e) => setForm({ ...form, location: e.target.value })}
                    />
                  </div>
                </div>
                <div>
                  <label className="form-label small fw-semibold">О себе</label>
                  <textarea
                    className="form-control"
                    rows={3}
                    value={form.bio}
                    onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  />
                </div>
                <button
                  type="submit"
                  className="btn btn-ch-primary"
                  disabled={saving}
                >
                  {saving ? "Сохранение..." : "Сохранить профиль"}
                </button>
              </form>
            </div>
          </div>
        </div>

        <div className="col-lg-7 d-flex flex-column gap-4">
          <div className="ch-card p-4">
            <h5 className="fw-bold mb-3">
              Моя профессиональная сеть ({acceptedConnections.length})
            </h5>

            {incomingRequests.length > 0 && (
              <div className="mb-3">
                <h6 className="small fw-bold text-primary text-uppercase">
                  Входящие запросы ({incomingRequests.length})
                </h6>
                <div className="d-flex flex-column gap-2">
                  {incomingRequests.map((c) => (
                    <div
                      key={c.id}
                      className="p-2 px-3 bg-light rounded border d-flex justify-content-between align-items-center flex-wrap gap-2"
                    >
                      <div>
                        <div className="fw-semibold small">{c.requester?.fullName}</div>
                        <div className="text-muted" style={{ fontSize: "0.78rem" }}>
                          {c.requester?.headline || c.requester?.email}
                        </div>
                      </div>
                      <div className="d-flex gap-2">
                        <button
                          type="button"
                          className="btn btn-sm btn-ch-primary"
                          onClick={() => handleAccept(c.id)}
                        >
                          Принять
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary"
                          onClick={() => handleRemoveConn(c.id)}
                        >
                          Отклонить
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {acceptedConnections.length === 0 ? (
              <p className="small text-muted mb-2">
                У вас пока нет подтверждённых контактов. Найдите коллег на{" "}
                <Link to="/">главной ленте</Link> или в разделе{" "}
                <Link to="/resumes">резюме</Link>.
              </p>
            ) : (
              <div className="d-flex flex-column gap-2">
                {acceptedConnections.map((c) => {
                  const peer =
                    c.requesterId === user?.id ? c.recipient : c.requester;
                  return (
                    <div
                      key={c.id}
                      className="p-2 px-3 border rounded d-flex justify-content-between align-items-center flex-wrap gap-2"
                    >
                      <div className="d-flex align-items-center gap-2">
                        <div
                          className="ch-avatar"
                          style={{ width: 36, height: 36, fontSize: "0.8rem" }}
                        >
                          {getInitials(peer?.fullName)}
                        </div>
                        <div>
                          <div className="small fw-semibold">
                            {peer?.fullName}{" "}
                            <RoleBadge role={peer?.role} />
                          </div>
                          <div className="text-muted" style={{ fontSize: "0.78rem" }}>
                            {peer?.headline || peer?.company || peer?.email}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger"
                        onClick={() => handleRemoveConn(c.id)}
                      >
                        Удалить
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {outgoingRequests.length > 0 && (
              <div className="mt-3 pt-2 border-top small text-muted">
                Исходящих запросов на рассмотрении: <strong>{outgoingRequests.length}</strong>
              </div>
            )}
          </div>

          {isEmployee && (
            <div className="ch-card p-4">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="fw-bold mb-0">Мои резюме ({myResumes.length})</h5>
                <Link to="/resumes?mine=true" className="btn btn-sm btn-ch-outline">
                  Управлять резюме →
                </Link>
              </div>
              {myResumes.length === 0 ? (
                <p className="small text-muted mb-0">
                  У вас пока нет резюме. Создайте первое резюме в разделе «Резюме и специалисты».
                </p>
              ) : (
                <ul className="list-group list-group-flush">
                  {myResumes.map((r) => (
                    <li
                      key={r.id}
                      className="list-group-item px-0 d-flex justify-content-between align-items-center"
                    >
                      <div>
                        <div className="fw-semibold small">{r.title}</div>
                        <div className="text-muted" style={{ fontSize: "0.78rem" }}>
                          Навыки: {(r.skills || []).join(", ") || "не указаны"}
                        </div>
                      </div>
                      <span className="badge bg-light text-dark border">
                        👁 {r.views || 0}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {isEmployer && (
            <div className="ch-card p-4">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="fw-bold mb-0">Мои вакансии ({myVacancies.length})</h5>
                <Link to="/vacancies?mine=true" className="btn btn-sm btn-ch-outline">
                  Управлять вакансиями и откликами →
                </Link>
              </div>
              {myVacancies.length === 0 ? (
                <p className="small text-muted mb-0">
                  Вы ещё не разместили ни одной вакансии.
                </p>
              ) : (
                <ul className="list-group list-group-flush">
                  {myVacancies.map((v) => (
                    <li
                      key={v.id}
                      className="list-group-item px-0 d-flex justify-content-between align-items-center"
                    >
                      <div>
                        <div className="fw-semibold small">{v.title}</div>
                        <div className="text-muted" style={{ fontSize: "0.78rem" }}>
                          {v.companyName} • {v.location}
                        </div>
                      </div>
                      <span className="badge bg-primary-subtle text-primary-emphasis">
                        Откликов: {(v.responses || []).length}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

