import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import RoleBadge from "./RoleBadge";
import { getInitials } from "../utils/format";
import styles from "../styles/Layout.module.css";

function LoginIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
      <polyline points="10 17 15 12 10 7" />
      <line x1="15" y1="12" x2="3" y2="12" />
    </svg>
  );
}

function RegisterIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="8.5" cy="7" r="4" />
      <line x1="20" y1="8" x2="20" y2="14" />
      <line x1="23" y1="11" x2="17" y2="11" />
    </svg>
  );
}

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate("/");
  };

  const navClass = ({ isActive }) =>
    `nav-link px-2 text-nowrap fw-medium ${isActive ? "text-primary fw-bold border-bottom border-primary border-2" : "text-secondary"}`;

  return (
    <nav className="navbar navbar-expand-lg bg-white border-bottom sticky-top shadow-sm">
      <div className="container">
        <Link
          className={styles.navbarBrand}
          to="/"
          onClick={() => setMenuOpen(false)}
        >
          <span className={styles.brandMark}>CHub</span>
          <span>CareerHub</span>
        </Link>

        <div className="d-flex d-lg-none align-items-center gap-2 ms-auto">
          {!isAuthenticated ? (
            <>
              <Link
                to="/login"
                className="btn btn-sm btn-ch-outline d-inline-flex align-items-center justify-content-center px-2 px-md-3"
                aria-label="Вход"
                title="Вход"
                onClick={() => setMenuOpen(false)}
              >
                <span className="d-inline d-md-none">
                  <LoginIcon />
                </span>
                <span className="d-none d-md-inline">Вход</span>
              </Link>
              <Link
                to="/register"
                className="btn btn-sm btn-ch-primary d-inline-flex align-items-center justify-content-center px-2 px-md-3"
                aria-label="Регистрация"
                title="Регистрация"
                onClick={() => setMenuOpen(false)}
              >
                <span className="d-inline d-md-none">
                  <RegisterIcon />
                </span>
                <span className="d-none d-md-inline">Регистрация</span>
              </Link>
            </>
          ) : (
            <Link
              to="/profile"
              className="text-decoration-none"
              aria-label="Профиль"
              onClick={() => setMenuOpen(false)}
            >
              <div
                className="ch-avatar"
                style={{ width: 32, height: 32, fontSize: "0.75rem" }}
              >
                {getInitials(user.fullName)}
              </div>
            </Link>
          )}

          <button
            className="navbar-toggler"
            type="button"
            aria-label="Переключить навигацию"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <span className="navbar-toggler-icon" />
          </button>
        </div>

        <div className={`collapse navbar-collapse ${menuOpen ? "show" : ""}`}>
          <ul className="navbar-nav me-auto mb-2 mb-lg-0 ms-lg-3">
            <li className="nav-item">
              <NavLink
                to="/"
                end
                className={navClass}
                onClick={() => setMenuOpen(false)}
              >
                Лента
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink
                to="/vacancies"
                className={navClass}
                onClick={() => setMenuOpen(false)}
              >
                Вакансии
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink
                to="/resumes"
                className={navClass}
                onClick={() => setMenuOpen(false)}
              >
                Резюме и специалисты
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink
                to="/chat"
                className={navClass}
                onClick={() => setMenuOpen(false)}
              >
                Чат
              </NavLink>
            </li>
            {isAuthenticated && (
              <li className="nav-item">
                <NavLink
                  to="/profile"
                  className={navClass}
                  onClick={() => setMenuOpen(false)}
                >
                  Профиль и сеть
                </NavLink>
              </li>
            )}
            {isAdmin && (
              <li className="nav-item">
                <NavLink
                  to="/admin"
                  className={navClass}
                  onClick={() => setMenuOpen(false)}
                >
                  Админ-панель
                </NavLink>
              </li>
            )}
            {isAuthenticated && (
              <li className="nav-item d-lg-none mt-2 pt-2 border-top">
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary w-100"
                  onClick={handleLogout}
                >
                  Выйти ({user.fullName})
                </button>
              </li>
            )}
          </ul>

          <div className="d-none d-lg-flex align-items-center gap-2">
            {isAuthenticated ? (
              <>
                <Link
                  to="/profile"
                  className="d-flex align-items-center gap-2 text-decoration-none text-dark me-2"
                >
                  <div
                    className="ch-avatar"
                    style={{ width: 34, height: 34, fontSize: "0.8rem" }}
                  >
                    {getInitials(user.fullName)}
                  </div>
                  <div className="lh-sm">
                    <div className="small fw-semibold">{user.fullName}</div>
                    <RoleBadge role={user.role} />
                  </div>
                </Link>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary"
                  onClick={handleLogout}
                >
                  Выйти
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-sm btn-ch-outline px-3">
                  Вход
                </Link>
                <Link to="/register" className="btn btn-sm btn-ch-primary px-3">
                  Регистрация
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}

