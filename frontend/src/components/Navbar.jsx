import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
export default function Navbar() {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const isAdmin = Boolean(user?.is_admin);
  const homePath = isAdmin ? "/admin/panel" : "/dashboard";

  return (
    <header className="topbar">
      <div style={{ display: "flex", flexDirection: "column" }}>
        <Link to={homePath} className="brand">
          <span className="brand-animated">File Preview App</span>
        </Link>
        <p className="subtle">
          {isAdmin
            ? "Admin workspace · user controls · security oversight"
            : "Secure uploads · instant previews · sharing"}
        </p>
      </div>
      <div className="topbar-actions">
        <button type="button" className="ghost-btn theme-toggle" onClick={toggleTheme}>
          {isDark ? "Light" : "Dark"}
        </button>
        <span className="badge">{user?.username}</span>
        <Link to={homePath} className="cta-btn">
          {isAdmin ? "Admin Panel" : "User Panel"}
        </Link>
        {isAdmin ? (
          <Link to="/admin/users" className="ghost-btn">
            Manage Users
          </Link>
        ) : null}
        <button type="button" className="ghost-btn" onClick={logout}>
          Logout
        </button>
      </div>
    </header>
  );
}
