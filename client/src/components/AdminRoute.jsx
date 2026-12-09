import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function AdminRoute({ children }) {
  const { isAuthenticated, isAdmin, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="d-flex justify-content-center py-5">
        <div className="spinner-border text-primary" role="status" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!isAdmin) {
    return (
      <div className="container py-5">
        <div className="alert alert-danger shadow-sm">
          <h4 className="alert-heading">Доступ запрещён (403)</h4>
          <p className="mb-0">
            Раздел «Панель администратора» доступен только пользователям с ролью{" "}
            <strong>admin</strong>.
          </p>
        </div>
      </div>
    );
  }

  return children;
}
