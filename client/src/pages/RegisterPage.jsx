import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const COMMON_WEAK_PASSWORDS = new Set([
  "123456",
  "12345678",
  "password",
  "qwerty",
  "111111",
  "admin123",
]);

function evaluatePasswordStrength(pwd) {
  if (!pwd) return null;
  if (COMMON_WEAK_PASSWORDS.has(pwd.toLowerCase()) || pwd.length < 6) {
    return {
      label: "Ненадёжный пароль — рекомендуем сменить",
      cls: "text-danger",
    };
  }
  const hasLower = /[a-zа-яё]/.test(pwd);
  const hasUpper = /[A-ZА-ЯЁ]/.test(pwd);
  const hasDigit = /\d/.test(pwd);
  const score = [pwd.length >= 8, hasLower && hasUpper, hasDigit].filter(Boolean).length;

  if (score >= 3) {
    return { label: "Надёжный пароль", cls: "text-success" };
  }
  return {
    label: "Средний пароль (добавьте цифры и заглавные буквы)",
    cls: "text-warning-emphasis",
  };
}

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    role: "employee",
    headline: "",
    company: "",
    location: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const passwordStrength = evaluatePasswordStrength(form.password);

  const handleChange = (field) => (e) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.password.length < 6) {
      setError("Пароль должен содержать не менее 6 символов.");
      return;
    }

    setSubmitting(true);
    try {
      await register(form);
      navigate("/profile");
    } catch (err) {
      setError(
        err.response?.data?.error || "Ошибка регистрации. Проверьте данные.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-md-7 col-lg-6">
          <div className="ch-card p-4">
            <h2 className="h4 fw-bold text-center mb-1">
              Регистрация в CareerHub
            </h2>
            <p className="text-muted text-center small mb-4">
              Создайте профессиональный профиль соискателя или работодателя
            </p>

            {error && <div className="alert alert-danger py-2 small">{error}</div>}

            <form onSubmit={handleSubmit} className="row g-3">
              <div className="col-12">
                <label className="form-label small fw-semibold">
                  Имя и фамилия *
                </label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Иван Иванов"
                  value={form.fullName}
                  onChange={handleChange("fullName")}
                  required
                />
              </div>

              <div className="col-md-6">
                <label className="form-label small fw-semibold">Email *</label>
                <input
                  type="email"
                  className="form-control"
                  placeholder="ivan@example.by"
                  value={form.email}
                  onChange={handleChange("email")}
                  required
                />
              </div>

              <div className="col-md-6">
                <label className="form-label small fw-semibold">
                  Пароль (от 6 символов) *
                </label>
                <input
                  type="password"
                  className="form-control"
                  placeholder="Минимум 6 символов"
                  value={form.password}
                  onChange={handleChange("password")}
                  required
                  minLength={6}
                />
                {passwordStrength && (
                  <div className={`form-text ${passwordStrength.cls}`}>
                    {passwordStrength.label}
                  </div>
                )}
              </div>

              <div className="col-md-6">
                <label className="form-label small fw-semibold">Роль *</label>
                <select
                  className="form-select"
                  value={form.role}
                  onChange={handleChange("role")}
                >
                  <option value="employee">Соискатель (employee)</option>
                  <option value="employer">Работодатель (employer)</option>
                </select>
              </div>

              <div className="col-md-6">
                <label className="form-label small fw-semibold">Город</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Например: Минск, Беларусь"
                  value={form.location}
                  onChange={handleChange("location")}
                />
              </div>

              <div className="col-md-6">
                <label className="form-label small fw-semibold">
                  Заголовок / Специализация
                </label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Frontend Developer / HR Manager"
                  value={form.headline}
                  onChange={handleChange("headline")}
                />
              </div>

              <div className="col-md-6">
                <label className="form-label small fw-semibold">Компания</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Название компании (если есть)"
                  value={form.company}
                  onChange={handleChange("company")}
                />
              </div>

              <div className="col-12 mt-3">
                <button
                  type="submit"
                  className="btn btn-ch-primary w-100 py-2"
                  disabled={submitting}
                >
                  {submitting ? "Создание аккаунта..." : "Создать аккаунт"}
                </button>
              </div>
            </form>

            <div className="text-center small mt-4">
              Уже зарегистрированы?{" "}
              <Link to="/login" className="fw-semibold text-decoration-none">
                Вход
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
