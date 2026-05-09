import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { fetchUsers } from "../api/admin";
import Navbar from "../components/Navbar";

export default function AdminPanelPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadUsers() {
    setLoading(true);
    setError("");

    try {
      const { data } = await fetchUsers();
      setUsers(Array.isArray(data) ? data : []);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Failed to load admin panel data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUsers();
  }, []);

  const stats = useMemo(() => {
    const totalUsers = users.length;
    const adminUsers = users.filter((item) => Boolean(item.is_admin)).length;
    const standardUsers = totalUsers - adminUsers;
    const totalFiles = users.reduce((acc, item) => acc + Number(item.file_count || 0), 0);

    return [
      { label: "Total Users", value: String(totalUsers) },
      { label: "Admin Users", value: String(adminUsers) },
      { label: "Standard Users", value: String(standardUsers) },
      { label: "Total Files", value: String(totalFiles) },
    ];
  }, [users]);

  const recentUsers = useMemo(() => {
    return [...users]
      .sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime())
      .slice(0, 5);
  }, [users]);

  return (
    <main className="dashboard-page">
      <Navbar />

      <section className="card admin-panel">
        <div className="admin-panel-head">
          <div>
            <h2>Admin Panel</h2>
            <p className="subtle">Dedicated tools for administration and user oversight.</p>
          </div>
          <button type="button" onClick={loadUsers} disabled={loading}>
            {loading ? "Refreshing..." : "Refresh data"}
          </button>
        </div>

        <div className="admin-home-links">
          <Link to="/admin/users" className="cta-btn">
            Manage Users
          </Link>
        </div>

        {error && <p className="error-text">{error}</p>}
      </section>

      <section className="kpi-grid" aria-label="Admin summary">
        {stats.map((stat) => (
          <article key={stat.label} className="card kpi-card">
            <p className="kpi-label">{stat.label}</p>
            <p className="kpi-value">{loading ? "..." : stat.value}</p>
          </article>
        ))}
      </section>

      <section className="card admin-panel">
        <h3>Recent Users</h3>
        <div className="admin-table-wrap" role="region" aria-label="Recent users table">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Username</th>
                <th>Email</th>
                <th>Role</th>
                <th>Files</th>
              </tr>
            </thead>
            <tbody>
              {!loading && recentUsers.length === 0 && (
                <tr>
                  <td colSpan={4}>No users found.</td>
                </tr>
              )}
              {recentUsers.map((item) => (
                <tr key={item.id}>
                  <td>{item.username}</td>
                  <td>{item.email}</td>
                  <td>{item.is_admin ? "Admin" : "User"}</td>
                  <td>{item.file_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
