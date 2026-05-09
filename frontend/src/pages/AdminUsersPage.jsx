import { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import { fetchUsers, removeUser } from "../api/admin";
import { useAuth } from "../context/AuthContext";

function formatDate(value) {
  if (!value) {
    return "-";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  return date.toLocaleString();
}

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  async function loadUsers() {
    setLoading(true);
    setError("");

    try {
      const { data } = await fetchUsers();
      setUsers(data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Failed to load users.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUsers();
  }, []);

  async function handleDelete(userId) {
    const target = users.find((item) => item.id === userId);
    const confirmed = window.confirm(
      `Delete user ${target?.username || "unknown"}? This will remove all their files.`
    );

    if (!confirmed) {
      return;
    }

    setDeletingId(userId);
    setError("");

    try {
      await removeUser(userId);
      setUsers((prev) => prev.filter((item) => item.id !== userId));
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Failed to delete user.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <main className="dashboard-page">
      <Navbar />

      <section className="card admin-panel">
        <div className="admin-panel-head">
          <div>
            <h2>User Management</h2>
            <p className="subtle">Admin tools to monitor and manage project users.</p>
          </div>
          <button type="button" onClick={loadUsers} disabled={loading}>
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {error && <p className="error-text">{error}</p>}

        <div className="admin-table-wrap" role="region" aria-label="Users table">
          <table className="admin-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Username</th>
                <th>Email</th>
                <th>Role</th>
                <th>Files</th>
                <th>Created</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {!loading && users.length === 0 && (
                <tr>
                  <td colSpan={7}>No users found.</td>
                </tr>
              )}

              {users.map((item) => {
                const isCurrent = item.id === currentUser?.id;
                const isAdmin = Boolean(item.is_admin);

                return (
                  <tr key={item.id}>
                    <td>{item.id}</td>
                    <td>{item.username}</td>
                    <td>{item.email}</td>
                    <td>
                      <span className={isAdmin ? "role-pill role-admin" : "role-pill role-user"}>
                        {isAdmin ? "Admin" : "User"}
                      </span>
                    </td>
                    <td>{item.file_count}</td>
                    <td>{formatDate(item.created_at)}</td>
                    <td>
                      <button
                        type="button"
                        className="ghost-btn"
                        disabled={isCurrent || deletingId === item.id}
                        onClick={() => handleDelete(item.id)}
                      >
                        {deletingId === item.id ? "Deleting..." : "Delete"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
