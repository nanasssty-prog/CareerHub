import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const DEMO_ACCOUNTS = [
  {
    label: "Соискатель",
    sub: "Анна Ковалёва (employee)",
    email: "anna@careerhub.by",
    password: "123456",
    cls: "btn-outline-primary",
  },
  {
    label: "Работодатель",
    sub: "Дмитрий Соколов (employer)",
    email: "hr@techminsk.by",
    password: "123456",
    cls: "btn-outline-success",
  },
  {
    label: "Администратор",
    sub: "Елена Морозова (admin)",
    email: "admin@careerhub.by",
    password: "123456",
    cls: "btn-outline-danger",
  },
];

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const performLogin = async (loginEmail, loginPassword) => {
    setError("");
    setSubmitting(true);
    try {
      const loggedUser = await login(loginEmail, loginPassword);
      const target =
        from.startsWith("/admin") && loggedUser.role !== "admin" ? "/" : from;
      navigate(target, { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.error || "Ошибка входа. Проверьте email и пароль.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await performLogin(email, password);
  };

  const handleDemoLogin = async (acc) => {
    setEmail(acc.email);
    setPassword(acc.password);
    await performLogin(acc.email, acc.password);
  };

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-md-6 col-lg-5">
          <div className="ch-card p-4">
            <h2 className="h4 fw-bold text-center mb-1">Вход в CareerHub</h2>
            <p className="text-muted text-center small mb-4">
              Профессиональная сеть для соискателей и работодателей
            </p>

            {error && <div className="alert alert-danger py-2 small">{error}</div>}

            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label className="form-label small fw-semibold">Email</label>
                <input
                  type="email"
                  className="form-control"
                  placeholder="name@company.by"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label small fw-semibold">Пароль</label>
                <input
                  type="password"
                  className="form-control"
                  placeholder="Введите пароль"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              <button
                type="submit"
                className="btn btn-ch-primary w-100 py-2"
                disabled={submitting}
              >
                {submitting ? "Выполняется вход..." : "Вход"}
              </button>
            </form>

            <div className="mt-4 pt-3 border-top">
              <div className="text-center small text-muted mb-2 fw-semibold">
                Быстрый демо-вход (для демонстрации ролей)
              </div>
              <div className="d-grid gap-2">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    disabled={submitting}
                    className={`btn btn-sm ${acc.cls} d-flex justify-content-between align-items-center`}
                    onClick={() => handleDemoLogin(acc)}
                  >
                    <span className="fw-semibold">Вход: {acc.label}</span>
                    <span className="small opacity-75">{acc.sub}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="text-center small mt-4">
              Нет аккаунта?{" "}
              <Link to="/register" className="fw-semibold text-decoration-none">
                Зарегистрироваться
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

