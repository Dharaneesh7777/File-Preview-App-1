import { Navigate, Route, Routes } from "react-router-dom";
import AdminRoute from "./components/AdminRoute";
import UserRoute from "./components/UserRoute";
import { useAuth } from "./context/AuthContext";
import AdminPanelPage from "./pages/AdminPanelPage";
import AdminUsersPage from "./pages/AdminUsersPage";
import DashboardPage from "./pages/DashboardPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import SharedFilePage from "./pages/SharedFilePage";

function App() {
  const { isAuthenticated, user } = useAuth();

  return (
    <Routes>
      <Route
        path="/"
        element={
          isAuthenticated ? (
            user?.is_admin ? <Navigate to="/admin/panel" replace /> : <Navigate to="/dashboard" replace />
          ) : (
            <LoginPage />
          )
        }
      />
      <Route
        path="/login"
        element={
          isAuthenticated ? (
            user?.is_admin ? <Navigate to="/admin/panel" replace /> : <Navigate to="/dashboard" replace />
          ) : (
            <Navigate to="/" replace />
          )
        }
      />
      <Route
        path="/admin/login"
        element={
          isAuthenticated ? (
            user?.is_admin ? <Navigate to="/admin/panel" replace /> : <Navigate to="/dashboard" replace />
          ) : (
            <LoginPage adminOnly />
          )
        }
      />
      <Route
        path="/register"
        element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <RegisterPage />}
      />
      <Route path="/share/:token" element={<SharedFilePage />} />

      <Route element={<UserRoute />}>
        <Route path="/dashboard" element={<DashboardPage />} />
      </Route>

      <Route element={<AdminRoute />}>
        <Route path="/admin" element={<Navigate to="/admin/panel" replace />} />
        <Route path="/admin/panel" element={<AdminPanelPage />} />
        <Route path="/admin/users" element={<AdminUsersPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
