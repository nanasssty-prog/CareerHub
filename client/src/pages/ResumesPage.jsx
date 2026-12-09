import { useEffect, useState, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  fetchResumes,
  fetchResumeById,
  createResume,
  updateResume,
  deleteResume,
  sendConnectionRequest,
} from "../api/client";
import { useAuth } from "../context/AuthContext";
import { getInitials } from "../utils/format";

export default function ResumesPage() {
  const { user, isAuthenticated, isEmployee, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [onlyMine, setOnlyMine] = useState(searchParams.get("mine") === "true");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [selectedResume, setSelectedResume] = useState(null);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    title: "",
    name: "",
    skills: "",
    experience: "",
    education: "",
    salaryExpected: "",
    about: "",
  });

  const loadResumes = useCallback(async (q = "", mine = false) => {
    try {
      setLoading(true);
      setError("");
      const params = {};
      if (q) params.search = q;
      if (mine) params.mine = "true";
      const res = await fetchResumes(params);
      setResumes(res.data || []);
    } catch {
      setError("Не удалось загрузить базу резюме.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadResumes(search, onlyMine && isEmployee);
    }, 300);
    return () => clearTimeout(timer);
  }, [search, onlyMine, isEmployee, loadResumes]);

  const toggleOnlyMine = (mineFlag) => {
    setOnlyMine(mineFlag);
    if (mineFlag) {
      setSearchParams({ mine: "true" });
    } else {
      setSearchParams({});
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setShowForm(false);
    setForm({
      title: "",
      name: user?.fullName || "",
      skills: "",
      experience: "",
      education: "",
      salaryExpected: "",
      about: "",
    });
  };

  const handleOpenCreate = () => {
    setEditingId(null);
    setForm({
      title: "",
      name: user?.fullName || "",
      skills: "",
      experience: "",
      education: "",
      salaryExpected: "",
      about: "",
    });
    setShowForm(true);
  };

  const handleEdit = (r) => {
    setEditingId(r.id);
    setForm({
      title: r.title || "",
      name: r.name || "",
      skills: Array.isArray(r.skills) ? r.skills.join(", ") : "",
      experience: r.experience || "",
      education: r.education || "",
      salaryExpected: r.salaryExpected ?? "",
      about: r.about || "",
    });
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      const payload = {
        ...form,
        salaryExpected: form.salaryExpected ? Number(form.salaryExpected) : null,
      };
      if (editingId) {
        const res = await updateResume(editingId, payload);
        setResumes((prev) =>
          prev.map((r) => (r.id === editingId ? res.data : r)),
        );
        setNotice("Резюме обновлено.");
      } else {
        const res = await createResume(payload);
        setResumes((prev) => [res.data, ...prev]);
        setNotice("Резюме опубликовано!");
      }
      resetForm();
    } catch (err) {
      setError(err.response?.data?.error || "Ошибка сохранения резюме.");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Удалить это резюме?")) return;
    try {
      await deleteResume(id);
      setResumes((prev) => prev.filter((r) => r.id !== id));
      if (selectedResume?.id === id) setSelectedResume(null);
      setNotice("Резюме удалено.");
    } catch (err) {
      setError(err.response?.data?.error || "Ошибка удаления резюме.");
    }
  };

  const handleViewDetails = async (id) => {
    try {
      const res = await fetchResumeById(id);
      setSelectedResume(res.data);
      setResumes((prev) =>
        prev.map((r) => (r.id === id ? { ...r, views: res.data.views } : r)),
      );
    } catch {
      setError("Не удалось загрузить карточку резюме.");
    }
  };

  const handleConnect = async (targetUserId) => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    try {
      await sendConnectionRequest(targetUserId);
      setNotice("Запрос на установление контакта отправлен!");
    } catch (err) {
      setError(err.response?.data?.error || "Запрос уже отправлен или контакт существует.");
    }
  };

  return (
    <div className="container py-4">
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <div>
          <h2 className="h4 fw-bold mb-0">Резюме и специалисты</h2>
        </div>

        <div className="d-flex align-items-center gap-2 flex-wrap">
          {isEmployee && (
            <div className="btn-group btn-group-sm" role="group">
              <button
                type="button"
                className={`btn ${!onlyMine ? "btn-primary" : "btn-outline-primary"}`}
                onClick={() => toggleOnlyMine(false)}
              >
                Все резюме
              </button>
              <button
                type="button"
                className={`btn ${onlyMine ? "btn-primary" : "btn-outline-primary"}`}
                onClick={() => toggleOnlyMine(true)}
              >
                Мои резюме
              </button>
            </div>
          )}

          {isEmployee ? (
            <button
              type="button"
              className="btn btn-ch-primary"
              onClick={() => (showForm ? resetForm() : handleOpenCreate())}
            >
              {showForm ? "Скрыть форму" : "+ Создать резюме"}
            </button>
          ) : !isAuthenticated ? (
            <button
              type="button"
              className="btn btn-sm btn-ch-outline"
              onClick={() => navigate("/login")}
            >
              Вход, чтобы разместить резюме
            </button>
          ) : null}
        </div>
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

      {isEmployee && showForm && (
        <div className="ch-card p-4 mb-4">
          <h5 className="fw-bold text-primary mb-3">
            {editingId ? "Редактировать резюме" : "Новое резюме"}
          </h5>
          <form onSubmit={handleSubmit} className="row g-3">
            <div className="col-md-6">
              <label className="form-label small fw-semibold">Желаемая должность *</label>
              <input
                type="text"
                className="form-control"
                placeholder="Например: Frontend React Developer"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
              />
            </div>
            <div className="col-md-6">
              <label className="form-label small fw-semibold">ФИО специалиста *</label>
              <input
                type="text"
                className="form-control"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
            <div className="col-md-6">
              <label className="form-label small fw-semibold">
                Навыки (через запятую)
              </label>
              <input
                type="text"
                className="form-control"
                placeholder="React, TypeScript, Node.js, PostgreSQL"
                value={form.skills}
                onChange={(e) => setForm({ ...form, skills: e.target.value })}
              />
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold">Опыт работы</label>
              <input
                type="text"
                className="form-control"
                placeholder="2 года"
                value={form.experience}
                onChange={(e) => setForm({ ...form, experience: e.target.value })}
              />
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold">Ожидаемая ЗП ($)</label>
              <input
                type="number"
                className="form-control"
                min="0"
                placeholder="1800"
                value={form.salaryExpected}
                onChange={(e) =>
                  setForm({ ...form, salaryExpected: e.target.value })
                }
              />
            </div>
            <div className="col-md-6">
              <label className="form-label small fw-semibold">Образование</label>
              <input
                type="text"
                className="form-control"
                placeholder="БГУИР / БГУ"
                value={form.education}
                onChange={(e) => setForm({ ...form, education: e.target.value })}
              />
            </div>
            <div className="col-12">
              <label className="form-label small fw-semibold">О себе и ключевые достижения</label>
              <textarea
                className="form-control"
                rows={3}
                value={form.about}
                onChange={(e) => setForm({ ...form, about: e.target.value })}
              />
            </div>
            <div className="col-12 d-flex gap-2">
              <button type="submit" className="btn btn-ch-primary px-4">
                {editingId ? "Сохранить" : "Опубликовать резюме"}
              </button>
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={resetForm}
              >
                Отмена
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="ch-card p-3 mb-3">
        <div className="row g-2 align-items-center">
          <div className="col-md-8">
            <input
              type="text"
              className="form-control"
              placeholder="Поиск резюме по должности, имени или навыку (например: React, Docker)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="col-md-4 text-md-end small text-muted">
            Найдено резюме: <strong className="text-dark">{resumes.length}</strong>
          </div>
        </div>
      </div>

      {selectedResume && (
        <div className="ch-card p-4 mb-4 border-primary">
          <div className="d-flex justify-content-between align-items-start">
            <div>
              <span className="badge bg-primary mb-2">Детали резюме</span>
              <h4 className="fw-bold mb-1">{selectedResume.title}</h4>
              <div className="text-muted small">
                {selectedResume.name}
                {selectedResume.author?.location
                  ? ` • ${selectedResume.author.location}`
                  : ""}
                {selectedResume.author?.email
                  ? ` • ${selectedResume.author.email}`
                  : ""}
              </div>
            </div>
            <button
              type="button"
              className="btn-close"
              onClick={() => setSelectedResume(null)}
            />
          </div>

          <div className="row g-3 mt-2 small">
            <div className="col-md-4">
              <strong>Опыт:</strong> {selectedResume.experience || "Не указан"}
            </div>
            <div className="col-md-4">
              <strong>Образование:</strong>{" "}
              {selectedResume.education || "Не указано"}
            </div>
            <div className="col-md-4">
              <strong>Ожидаемая ЗП:</strong>{" "}
              {selectedResume.salaryExpected
                ? `${selectedResume.salaryExpected} $`
                : "По договорённости"}
            </div>
          </div>

          {selectedResume.about && (
            <p className="mt-3 mb-2">{selectedResume.about}</p>
          )}

          <div className="d-flex justify-content-between align-items-center mt-3 pt-2 border-top small text-muted">
            <span>👁 Просмотров: {selectedResume.views || 0}</span>
            {selectedResume.userId && user?.id !== selectedResume.userId && (
              <button
                type="button"
                className="btn btn-sm btn-ch-primary"
                onClick={() => handleConnect(selectedResume.userId)}
              >
                + Добавить в сеть контактов
              </button>
            )}
          </div>
        </div>
      )}

      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status" />
        </div>
      ) : resumes.length === 0 ? (
        <div className="ch-card p-5 text-center text-muted">
          Резюме не найдены.
        </div>
      ) : (
        <div className="row g-3">
          {resumes.map((r) => {
            const isOwner = user && (r.userId === user.id || isAdmin);
            const skills = Array.isArray(r.skills) ? r.skills : [];
            return (
              <div key={r.id} className="col-md-6">
                <div className="ch-card p-4 h-100 d-flex flex-column">
                  <div className="d-flex justify-content-between align-items-start gap-2">
                    <div className="d-flex align-items-center gap-2">
                      <div className="ch-avatar">{getInitials(r.name)}</div>
                      <div>
                        <div className="d-flex align-items-center gap-2 flex-wrap">
                          <h5 className="fw-bold mb-0 text-primary">{r.title}</h5>
                          {user && r.userId === user.id && (
                            <span className="badge bg-primary-subtle text-primary-emphasis">
                              Ваше резюме
                            </span>
                          )}
                        </div>
                        <div className="small text-secondary fw-semibold">
                          {r.name}
                        </div>
                      </div>
                    </div>
                    {r.salaryExpected && (
                      <span className="badge bg-success-subtle text-success-emphasis px-2 py-1">
                        {r.salaryExpected} $
                      </span>
                    )}
                  </div>

                  <div className="small text-muted mt-2">
                    {r.experience && <span>Опыт: {r.experience}</span>}
                    {r.experience && r.education && " • "}
                    {r.education && <span>{r.education}</span>}
                  </div>

                  {r.about && (
                    <p className="small text-secondary mt-2 mb-2 flex-grow-1">
                      {r.about}
                    </p>
                  )}

                  {skills.length > 0 && (
                    <div className="d-flex flex-wrap gap-1 my-2">
                      {skills.map((s, idx) => (
                        <span key={`${r.id}-s-${idx}`} className="ch-tag">
                          {s}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mt-auto pt-3 border-top">
                    <span className="small text-muted">
                      👁 Просмотров: <strong>{r.views || 0}</strong>
                    </span>
                    <div className="d-flex gap-2">
                      <button
                        type="button"
                        className="btn btn-sm btn-ch-outline"
                        onClick={() => handleViewDetails(r.id)}
                      >
                        Подробнее
                      </button>
                      {r.userId && user?.id !== r.userId && (
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => handleConnect(r.userId)}
                        >
                          + Контакт
                        </button>
                      )}
                      {isOwner && (
                        <>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-warning"
                            onClick={() => handleEdit(r)}
                          >
                            Ред.
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => handleDelete(r.id)}
                          >
                            Удал.
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

