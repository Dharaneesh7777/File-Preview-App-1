import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { register } from "../api/auth";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

export default function RegisterPage() {
  const navigate = useNavigate();
  const { saveAuth } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [form, setForm] = useState({ username: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const { data } = await register(form);
      saveAuth(data);
      navigate("/dashboard");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Registration failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <button type="button" className="ghost-btn auth-theme-toggle" onClick={toggleTheme}>
        {isDark ? "Light mode" : "Dark mode"}
      </button>

      <section className="auth-shell card">
        <div className="auth-showcase">
          <div className="orb orb-large orb-spin" />
          <div className="orb orb-small orb-spin-reverse" />
          <h2>Start your secure workspace</h2>
          <p className="subtle">Create an account to upload, preview, and share files confidently.</p>
          <ul>
            <li>Upload images, videos, text, and documents</li>
            <li>Generate secure links for controlled previews</li>
            <li>Manage all files in one clean dashboard</li>
          </ul>
        </div>

        <form className="auth-card" onSubmit={handleSubmit}>
          <h2>Create Account</h2>
          <p className="subtle">Register to upload and preview files securely.</p>

          <label htmlFor="username">Username</label>
          <input
            id="username"
            type="text"
            value={form.username}
            onChange={(event) => setForm({ ...form, username: event.target.value })}
            required
          />

          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            value={form.email}
            onChange={(event) => setForm({ ...form, email: event.target.value })}
            required
          />

          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            value={form.password}
            onChange={(event) => setForm({ ...form, password: event.target.value })}
            minLength={6}
            required
          />

          {error && <p className="error-text">{error}</p>}

          <button type="submit" disabled={loading}>
            {loading ? "Creating..." : "Register"}
          </button>

          <p className="subtle auth-link-row">
            Already registered? <Link to="/login">Login</Link>
          </p>
        </form>
      </section>
    </main>
  );
}
