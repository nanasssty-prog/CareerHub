import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  fetchVacancies,
  addVacancy,
  updateVacancy,
  deleteVacancy,
  applyToVacancy,
  updateResponseStatus,
  fetchResumes,
} from "../api/client";
import { useCrud } from "../hooks/useCrud";
import { useAuth } from "../context/AuthContext";

const RESPONSE_STATUS_LABELS = {
  pending: { text: "На рассмотрении", cls: "bg-warning-subtle text-warning-emphasis" },
  invited: { text: "Приглашён на интервью", cls: "bg-success-subtle text-success-emphasis" },
  rejected: { text: "Отклонён", cls: "bg-danger-subtle text-danger-emphasis" },
};

export default function VacancyList() {
  const { user, isAuthenticated, isEmployer, isEmployee, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const {
    items: vacancies,
    setItems: setVacancies,
    loading,
    error,
    actionError,
    setActionError,
    create,
    update,
    remove,
    reload,
  } = useCrud({
    fetchItems: fetchVacancies,
    addItem: addVacancy,
    updateItem: updateVacancy,
    deleteItem: deleteVacancy,
  });

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [title, setTitle] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [employmentType, setEmploymentType] = useState("Полная занятость");
  const [experienceLevel, setExperienceLevel] = useState("Middle");
  const [skillsRequired, setSkillsRequired] = useState("");
  const [salaryFrom, setSalaryFrom] = useState("");
  const [salaryTo, setSalaryTo] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const [levelFilter, setLevelFilter] = useState("all");
  const [sortType, setSortType] = useState("default");
  const [onlyMine, setOnlyMine] = useState(searchParams.get("mine") === "true");

  const [applyingVacancyId, setApplyingVacancyId] = useState(null);
  const [coverLetter, setCoverLetter] = useState("");
  const [selectedResumeId, setSelectedResumeId] = useState("");
  const [myResumes, setMyResumes] = useState([]);
  const [expandedResponsesId, setExpandedResponsesId] = useState(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!isAuthenticated || !isEmployee) return undefined;
    let active = true;
    fetchResumes({ mine: "true" })
      .then((res) => {
        if (!active) return;
        setMyResumes(res.data || []);
        if (res.data?.length > 0) {
          setSelectedResumeId(String(res.data[0].id));
        }
      })
      .catch(() => {
        if (active) setMyResumes([]);
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated, isEmployee]);

  useEffect(() => {
    const timer = setTimeout(() => {
      reload({
        search: searchQuery,
        experienceLevel: levelFilter,
        ...(onlyMine && isEmployer ? { mine: "true" } : {}),
      });
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, levelFilter, onlyMine, isEmployer, reload]);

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
    setTitle("");
    setCompanyName("");
    setDescription("");
    setLocation("");
    setEmploymentType("Полная занятость");
    setExperienceLevel("Middle");
    setSkillsRequired("");
    setSalaryFrom("");
    setSalaryTo("");
  };

  const handleOpenCreate = () => {
    setEditingId(null);
    setTitle("");
    setCompanyName("");
    setDescription("");
    setLocation("");
    setEmploymentType("Полная занятость");
    setExperienceLevel("Middle");
    setSkillsRequired("");
    setSalaryFrom("");
    setSalaryTo("");
    setShowForm(true);
  };

  const handleEdit = (vacancy) => {
    setEditingId(vacancy.id);
    setTitle(vacancy.title || "");
    setCompanyName(vacancy.companyName || "");
    setDescription(vacancy.description || "");
    setLocation(vacancy.location || "");
    setEmploymentType(vacancy.employmentType || "Полная занятость");
    setExperienceLevel(vacancy.experienceLevel || "Middle");
    setSkillsRequired(vacancy.skillsRequired || "");
    setSalaryFrom(vacancy.salaryFrom ?? "");
    setSalaryTo(vacancy.salaryTo ?? "");
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !companyName.trim()) return;

    const payload = {
      title: title.trim(),
      companyName: companyName.trim(),
      description: description.trim(),
      location: location.trim(),
      employmentType,
      experienceLevel,
      skillsRequired: skillsRequired.trim(),
      salaryFrom: salaryFrom ? Number(salaryFrom) : null,
      salaryTo: salaryTo ? Number(salaryTo) : null,
    };

    const ok = editingId
      ? await update(editingId, payload)
      : await create(payload);

    if (ok) {
      setNotice(editingId ? "Вакансия обновлена." : "Новая вакансия опубликована!");
      resetForm();
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Удалить эту вакансию?")) return;
    const ok = await remove(id);
    if (ok) {
      setNotice("Вакансия удалена.");
      if (editingId === id) resetForm();
    }
  };

  const handleApplySubmit = async (vacancyId) => {
    setActionError(null);
    setNotice("");
    try {
      const res = await applyToVacancy(vacancyId, {
        resumeId: selectedResumeId ? Number(selectedResumeId) : null,
        coverLetter,
      });
      setVacancies((prev) =>
        prev.map((v) => (v.id === vacancyId ? res.data.vacancy : v)),
      );
      setApplyingVacancyId(null);
      setCoverLetter("");
      setNotice("Ваш отклик успешно отправлен работодателю!");
    } catch (err) {
      setActionError(err.response?.data?.error || "Не удалось отправить отклик.");
    }
  };

  const handleStatusChange = async (vacancyId, responseId, newStatus) => {
    try {
      const res = await updateResponseStatus(vacancyId, responseId, newStatus);
      setVacancies((prev) =>
        prev.map((v) => (v.id === vacancyId ? res.data.vacancy : v)),
      );
      setNotice("Статус отклика обновлён.");
    } catch (err) {
      setActionError(
        err.response?.data?.error || "Ошибка при изменении статуса отклика.",
      );
    }
  };

  const sortedVacancies = [...vacancies].sort((a, b) => {
    const sal = (v) => Number(v.salaryFrom) || Number(v.salaryTo) || 0;
    switch (sortType) {
      case "title_asc":
        return (a.title || "").localeCompare(b.title || "");
      case "salary_desc":
        return sal(b) - sal(a);
      case "salary_asc":
        return sal(a) - sal(b);
      default:
        return 0;
    }
  });

  const salariesWithValue = sortedVacancies.filter((v) => Number(v.salaryFrom) > 0);
  const averageSalary =
    salariesWithValue.length > 0
      ? Math.round(
          salariesWithValue.reduce((acc, v) => acc + Number(v.salaryFrom), 0) /
            salariesWithValue.length,
        )
      : 0;

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <div>
          <h2 className="h4 mb-0 fw-bold">Каталог вакансий</h2>
        </div>

        <div className="d-flex align-items-center gap-2 flex-wrap">
          {isEmployer && (
            <div className="btn-group btn-group-sm" role="group">
              <button
                type="button"
                className={`btn ${!onlyMine ? "btn-primary" : "btn-outline-primary"}`}
                onClick={() => toggleOnlyMine(false)}
              >
                Все вакансии
              </button>
              <button
                type="button"
                className={`btn ${onlyMine ? "btn-primary" : "btn-outline-primary"}`}
                onClick={() => toggleOnlyMine(true)}
              >
                Мои вакансии и отклики
              </button>
            </div>
          )}

          {isEmployer ? (
            <button
              type="button"
              className="btn btn-ch-primary"
              onClick={() => (showForm ? resetForm() : handleOpenCreate())}
            >
              {showForm ? "Скрыть форму" : "+ Разместить вакансию"}
            </button>
          ) : !isAuthenticated ? (
            <button
              type="button"
              className="btn btn-sm btn-ch-outline"
              onClick={() => navigate("/login")}
            >
              Вход, чтобы откликаться или публиковать вакансии
            </button>
          ) : null}
        </div>
      </div>

      {notice && (
        <div className="alert alert-success alert-dismissible fade show py-2">
          {notice}
          <button
            type="button"
            className="btn-close"
            onClick={() => setNotice("")}
          />
        </div>
      )}

      {actionError && (
        <div className="alert alert-danger alert-dismissible fade show py-2">
          {actionError}
          <button
            type="button"
            className="btn-close"
            onClick={() => setActionError(null)}
          />
        </div>
      )}

      {isEmployer && showForm && (
        <div className="ch-card p-4 mb-4">
          <h5 className="fw-bold mb-3 text-primary">
            {editingId ? "Редактирование вакансии" : "Новая вакансия"}
          </h5>
          <form onSubmit={handleSubmit} className="row g-3">
            <div className="col-md-6">
              <label className="form-label small fw-semibold">Должность *</label>
              <input
                type="text"
                className="form-control"
                placeholder="Например: Frontend Developer (React)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>
            <div className="col-md-6">
              <label className="form-label small fw-semibold">Компания *</label>
              <input
                type="text"
                className="form-control"
                placeholder={user?.company || "Например: TechMinsk Solutions"}
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                required
              />
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">Локация</label>
              <input
                type="text"
                className="form-control"
                placeholder="Например: Минск / Удалённо"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">Формат занятости</label>
              <select
                className="form-select"
                value={employmentType}
                onChange={(e) => setEmploymentType(e.target.value)}
              >
                <option value="Полная занятость">Полная занятость</option>
                <option value="Частичная занятость">Частичная занятость</option>
                <option value="Удалённая работа">Удалённая работа</option>
                <option value="Стажировка">Стажировка</option>
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">Уровень</label>
              <select
                className="form-select"
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value)}
              >
                <option value="Без опыта">Без опыта</option>
                <option value="Junior">Junior</option>
                <option value="Middle">Middle</option>
                <option value="Senior">Senior</option>
                <option value="Lead">Lead</option>
              </select>
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold">ЗП от (USD)</label>
              <input
                type="number"
                className="form-control"
                min="0"
                placeholder="1500"
                value={salaryFrom}
                onChange={(e) => setSalaryFrom(e.target.value)}
              />
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold">ЗП до (USD)</label>
              <input
                type="number"
                className="form-control"
                min="0"
                placeholder="2500"
                value={salaryTo}
                onChange={(e) => setSalaryTo(e.target.value)}
              />
            </div>
            <div className="col-md-6">
              <label className="form-label small fw-semibold">Ключевые навыки</label>
              <input
                type="text"
                className="form-control"
                placeholder="React, Node.js, PostgreSQL, Docker"
                value={skillsRequired}
                onChange={(e) => setSkillsRequired(e.target.value)}
              />
            </div>
            <div className="col-12">
              <label className="form-label small fw-semibold">Описание вакансии</label>
              <textarea
                className="form-control"
                rows={3}
                placeholder="Опишите задачи, команду и условия работы..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div className="col-12 d-flex gap-2">
              <button type="submit" className="btn btn-ch-primary px-4">
                {editingId ? "Сохранить изменения" : "Опубликовать"}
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
          <div className="col-md-5">
            <input
              type="text"
              className="form-control"
              placeholder="Поиск по должности, компании или навыкам..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="col-md-3">
            <select
              className="form-select"
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value)}
            >
              <option value="all">Все уровни</option>
              <option value="Junior">Junior</option>
              <option value="Middle">Middle</option>
              <option value="Senior">Senior</option>
              <option value="Lead">Lead</option>
            </select>
          </div>
          <div className="col-md-4">
            <select
              className="form-select"
              value={sortType}
              onChange={(e) => setSortType(e.target.value)}
            >
              <option value="default">Сначала новые</option>
              <option value="title_asc">Название (А–Я)</option>
              <option value="salary_desc">Зарплата (по убыванию)</option>
              <option value="salary_asc">Зарплата (по возрастанию)</option>
            </select>
          </div>
        </div>

        <div className="d-flex justify-content-between flex-wrap gap-2 mt-3 pt-2 border-top small text-muted">
          <span>
            Найдено вакансий: <strong className="text-dark">{sortedVacancies.length}</strong>
          </span>
          <span>
            Средняя зарплата (от):{" "}
            <strong className="text-success">
              {averageSalary > 0 ? `${averageSalary} $` : "не указана"}
            </strong>
          </span>
        </div>
      </div>

      {loading && (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status" />
          <p className="text-muted mt-2 mb-0">Загрузка вакансий...</p>
        </div>
      )}

      {!loading && error && (
        <div className="alert alert-danger">
          <p className="mb-2">{error}</p>
          <button
            type="button"
            className="btn btn-sm btn-danger"
            onClick={() =>
              reload({
                search: searchQuery,
                experienceLevel: levelFilter,
                ...(onlyMine && isEmployer ? { mine: "true" } : {}),
              })
            }
          >
            Повторить
          </button>
        </div>
      )}

      {!loading && !error && sortedVacancies.length === 0 && (
        <div className="ch-card p-5 text-center text-muted">
          По вашему запросу вакансий не найдено.
        </div>
      )}

      {!loading && !error && (
        <div className="d-flex flex-column gap-3">
          {sortedVacancies.map((v) => {
            const isAuthor = user && v.authorId === user.id;
            const isOwner = Boolean(isAuthor || isAdmin);
            const myResponse = user
              ? (v.responses || []).find((r) => r.candidateId === user.id)
              : null;
            const skills = (v.skillsRequired || "")
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean);

            return (
              <div key={v.id} className="ch-card p-4">
                <div className="d-flex justify-content-between align-items-start flex-wrap gap-2">
                  <div>
                    <div className="d-flex align-items-center gap-2 flex-wrap">
                      <h3 className="h5 fw-bold mb-1 text-primary">{v.title}</h3>
                      {isAuthor && (
                        <span className="badge bg-primary-subtle text-primary-emphasis mb-1">
                          Ваша вакансия
                        </span>
                      )}
                    </div>
                    <div className="text-dark fw-semibold small">
                      {v.companyName}
                      <span className="text-muted fw-normal">
                        {v.location ? ` • ${v.location}` : ""} •{" "}
                        {v.employmentType || "Полная занятость"}
                      </span>
                    </div>
                  </div>
                  <div className="text-end">
                    <span className="badge bg-success-subtle text-success-emphasis fs-6 px-3 py-2">
                      {v.salaryFrom || v.salaryTo
                        ? `${v.salaryFrom ? `от ${v.salaryFrom}$` : ""} ${v.salaryTo ? `до ${v.salaryTo}$` : ""}`.trim()
                        : "По договорённости"}
                    </span>
                    <div className="mt-1">
                      <span className="badge bg-light text-dark border">
                        {v.experienceLevel || "Middle"}
                      </span>
                    </div>
                  </div>
                </div>

                {v.description && (
                  <p className="text-secondary mt-3 mb-2">{v.description}</p>
                )}

                {skills.length > 0 && (
                  <div className="d-flex flex-wrap gap-2 mt-2">
                    {skills.map((skill, idx) => (
                      <span key={`${v.id}-sk-${idx}`} className="ch-tag">
                        {skill}
                      </span>
                    ))}
                  </div>
                )}

                <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mt-3 pt-3 border-top">
                  <div className="small text-muted">
                    Откликов:{" "}
                    <strong>
                      {v.responsesCount ?? (v.responses || []).length}
                    </strong>
                    {v.authorName ? ` • Контакт: ${v.authorName}` : ""}
                  </div>

                  <div className="d-flex gap-2 flex-wrap">
                    {(!isAuthenticated || user?.role === "employee") && (
                      myResponse ? (
                        <span
                          className={`badge py-2 px-3 ${RESPONSE_STATUS_LABELS[myResponse.status]?.cls || "bg-info-subtle text-info-emphasis"}`}
                        >
                          Ваш отклик: {RESPONSE_STATUS_LABELS[myResponse.status]?.text || myResponse.status}
                        </span>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-sm btn-ch-primary"
                          onClick={() => {
                            if (!isAuthenticated) {
                              navigate("/login");
                              return;
                            }
                            setApplyingVacancyId(
                              applyingVacancyId === v.id ? null : v.id,
                            );
                          }}
                        >
                          Откликнуться
                        </button>
                      )
                    )}

                    {isOwner && (
                      <>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary"
                          onClick={() =>
                            setExpandedResponsesId(
                              expandedResponsesId === v.id ? null : v.id,
                            )
                          }
                        >
                          Отклики ({(v.responses || []).length})
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-warning"
                          onClick={() => handleEdit(v)}
                        >
                          Редактировать
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => handleDelete(v.id)}
                        >
                          Удалить
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {applyingVacancyId === v.id && (
                  <div className="mt-3 p-3 bg-light rounded border">
                    <h6 className="fw-bold mb-2">Отклик на вакансию «{v.title}»</h6>
                    {myResumes.length > 0 && (
                      <div className="mb-2">
                        <label className="form-label small fw-semibold">
                          Прикрепить резюме
                        </label>
                        <select
                          className="form-select form-select-sm"
                          value={selectedResumeId}
                          onChange={(e) => setSelectedResumeId(e.target.value)}
                        >
                          <option value="">Без привязки резюме</option>
                          {myResumes.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.title}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                    <div className="mb-2">
                      <label className="form-label small fw-semibold">
                        Сопроводительное письмо
                      </label>
                      <textarea
                        className="form-control form-control-sm"
                        rows={2}
                        placeholder="Коротко расскажите о своём опыте и почему интересна вакансия..."
                        value={coverLetter}
                        onChange={(e) => setCoverLetter(e.target.value)}
                      />
                    </div>
                    <div className="d-flex gap-2">
                      <button
                        type="button"
                        className="btn btn-sm btn-ch-primary"
                        onClick={() => handleApplySubmit(v.id)}
                      >
                        Отправить отклик
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary"
                        onClick={() => setApplyingVacancyId(null)}
                      >
                        Отмена
                      </button>
                    </div>
                  </div>
                )}

                {isOwner && expandedResponsesId === v.id && (
                  <div className="mt-3 p-3 bg-light rounded border">
                    <h6 className="fw-bold mb-2">Отклики кандидатов</h6>
                    {(v.responses || []).length === 0 ? (
                      <p className="text-muted small mb-0">Откликов пока нет.</p>
                    ) : (
                      <div className="d-flex flex-column gap-2">
                        {v.responses.map((r) => {
                          const st =
                            RESPONSE_STATUS_LABELS[r.status] ||
                            RESPONSE_STATUS_LABELS.pending;
                          return (
                            <div
                              key={r._id}
                              className="bg-white p-3 rounded border d-flex justify-content-between align-items-start flex-wrap gap-2"
                            >
                              <div>
                                <div className="fw-semibold">
                                  {r.candidateName}{" "}
                                  {r.candidateEmail && (
                                    <span className="text-muted small fw-normal">
                                      ({r.candidateEmail})
                                    </span>
                                  )}
                                </div>
                                {r.resumeTitle && (
                                  <div className="small text-primary">
                                    Резюме: {r.resumeTitle}
                                  </div>
                                )}
                                {r.coverLetter && (
                                  <p className="small text-secondary mb-1 mt-1">
                                    {r.coverLetter}
                                  </p>
                                )}
                                <span className={`badge ${st.cls}`}>{st.text}</span>
                              </div>
                              <div className="btn-group btn-group-sm">
                                <button
                                  type="button"
                                  className="btn btn-outline-success"
                                  onClick={() =>
                                    handleStatusChange(v.id, r._id, "invited")
                                  }
                                >
                                  Пригласить
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-outline-danger"
                                  onClick={() =>
                                    handleStatusChange(v.id, r._id, "rejected")
                                  }
                                >
                                  Отклонить
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

