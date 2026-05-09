import { useState } from "react";

import { Link, useLocation, useNavigate } from "react-router-dom";
import { login } from "../api/auth";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

export default function LoginPage({ adminOnly = false }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { saveAuth } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const { data } = await login(form);

      if (adminOnly && !data?.user?.is_admin) {
        setError("Admin account is required.");
        return;
      }

      saveAuth(data);

      const nextPath = location.state?.from?.pathname;
      const isAdmin = Boolean(data?.user?.is_admin);

      if (adminOnly) {
        navigate(nextPath?.startsWith("/admin") ? nextPath : "/admin/panel", { replace: true });
        return;
      }

      if (isAdmin) {
        navigate(nextPath?.startsWith("/admin") ? nextPath : "/admin/panel", { replace: true });
        return;
      }

      navigate(nextPath && !nextPath.startsWith("/admin") ? nextPath : "/dashboard", { replace: true });
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Login failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <button type="button" className="ghost-btn auth-theme-toggle" onClick={toggleTheme}>
        {isDark ? "Light mode" : "Dark mode"}
      </button>

      <section className="auth-shell card animated-enter" style={{ "--enter-delay": "20ms" }}>
        <div className="auth-showcase">
          <div className="orb orb-large orb-spin" />
          <div className="orb orb-small orb-spin-reverse" />
          <h2>One dashboard for secure files</h2>
          <p className="subtle">Preview documents instantly. Share safely. Stay productive.</p>
          <ul>
            <li>Encrypted storage and password-protected files</li>
            <li>Signed links for secure short-lived previews</li>
            <li>Fast sharing workflows for teams</li>
          </ul>
        </div>

        <form className="auth-card" onSubmit={handleSubmit}>
          <h2>{adminOnly ? "Admin Login" : "Welcome Back"}</h2>
          <p className="subtle">
            {adminOnly ? "Sign in with an admin account." : "Sign in to manage your files."}
          </p>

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
            required
          />

          <div aria-live="polite">
            {error && <p className="error-text">{error}</p>}
          </div>

          <button type="submit" disabled={loading}>
            {loading ? "Signing in..." : adminOnly ? "Login as Admin" : "Login"}
          </button>

          {!adminOnly && (
            <p className="subtle auth-link-row">
              No account? <Link to="/register">Create one</Link>
            </p>
          )}

          {!adminOnly && (
            <p className="subtle auth-link-row">
              Are you an admin? <Link to="/admin/login">Login as admin</Link>
            </p>
          )}
          {adminOnly && (
            <p className="subtle auth-link-row">
              Not an admin? <Link to="/">User login</Link>
            </p>
          )}
        </form>
      </section>

      <section className="landing-stack" aria-label="SaaS marketing sections">
        <section className="card trust-strip animated-enter" style={{ "--enter-delay": "80ms" }}>
          <p className="subtle">Trusted by fast-moving teams at</p>
          <div className="logo-row" role="list" aria-label="Trusted organizations">
            <span className="logo-pill" role="listitem">ACME CLOUD</span>
            <span className="logo-pill" role="listitem">NORTHSTAR LABS</span>
            <span className="logo-pill" role="listitem">PIXELFORGE</span>
            <span className="logo-pill" role="listitem">VERDANT OPS</span>
          </div>
          <div className="trust-badges" role="list" aria-label="Trust badges">
            <span className="trust-badge" role="listitem">AES-256 Encrypted</span>
            <span className="trust-badge" role="listitem">Signed Preview URLs</span>
            <span className="trust-badge" role="listitem">Access Passwords</span>
          </div>
        </section>

        <section className="card landing-section animated-enter" style={{ "--enter-delay": "130ms" }}>
          <h3>Built for modern teams</h3>
          <div className="feature-grid">
            <article className="feature-card">
              <h4>Encrypted by default</h4>
              <p className="subtle">Files are encrypted at rest with optional access passwords.</p>
            </article>
            <article className="feature-card">
              <h4>Instant previews</h4>
              <p className="subtle">Preview images, PDFs, videos, and text with minimal clicks.</p>
            </article>
            <article className="feature-card">
              <h4>Controlled sharing</h4>
              <p className="subtle">Generate expiring links and protect access with share passwords.</p>
            </article>
          </div>
        </section>

        <section className="card landing-section animated-enter" style={{ "--enter-delay": "170ms" }}>
          <h3>Simple pricing</h3>
          <div className="pricing-grid">
            <article className="pricing-card">
              <p className="tier">Starter</p>
              <p className="price">$0</p>
              <p className="subtle">Great for personal secure uploads.</p>
            </article>
            <article className="pricing-card pricing-card-featured">
              <p className="tier">Pro</p>
              <p className="price">$12</p>
              <p className="subtle">Advanced sharing controls for growing teams.</p>
            </article>
            <article className="pricing-card">
              <p className="tier">Business</p>
              <p className="price">$39</p>
              <p className="subtle">Audit-ready workflows and priority support.</p>
            </article>
          </div>
        </section>

        <section className="card landing-section animated-enter" style={{ "--enter-delay": "210ms" }}>
          <h3>What customers say</h3>
          <div className="testimonial-grid">
            <blockquote className="testimonial-card">
              “Secure previews helped us replace slow email attachment workflows.”
            </blockquote>
            <blockquote className="testimonial-card">
              “Our clients love expiring links and password-protected files.”
            </blockquote>
            <blockquote className="testimonial-card">
              “Clean dashboard, fast upload flow, and excellent usability.”
            </blockquote>
          </div>
        </section>

        <section className="card landing-section animated-enter" style={{ "--enter-delay": "250ms" }}>
          <h3>FAQ</h3>
          <div className="faq-grid">
            <article className="faq-item">
              <h4>Can I share files securely?</h4>
              <p className="subtle">Yes. Use password-protected and expiring share links from your dashboard.</p>
            </article>
            <article className="faq-item">
              <h4>Which files are previewable?</h4>
              <p className="subtle">Images, PDFs, videos, and text files support in-app preview.</p>
            </article>
            <article className="faq-item">
              <h4>Do I need a paid plan?</h4>
              <p className="subtle">No, you can start free and upgrade when you need team-focused controls.</p>
            </article>
          </div>
        </section>

        <section className="card sticky-cta animated-enter" style={{ "--enter-delay": "290ms" }} aria-label="Call to action">
          <div>
            <h4>Ready to secure your file workflows?</h4>
            <p className="subtle">Create an account and start sharing in minutes.</p>
          </div>
          <div className="sticky-cta-actions">
            <Link to="/register" className="cta-btn">Start free</Link>
            <Link to="/register" className="ghost-btn">View plans</Link>
          </div>
        </section>
      </section>
    </main>
  );
}
