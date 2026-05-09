import { useEffect, useMemo, useState, useRef } from "react";
import { deleteFile, downloadFile, fetchFiles, verifyFileAccess } from "../api/files";
import Navbar from "../components/Navbar";
import Hero3D from "../components/Hero3D";
import UploadForm from "../components/UploadForm";
import FileList from "../components/FileList";
import FilePreviewModal from "../components/FilePreviewModal";
import PasswordPromptModal from "../components/PasswordPromptModal";
import ShareLinkModal from "../components/ShareLinkModal";

export default function DashboardPage() {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [selectedFilePassword, setSelectedFilePassword] = useState("");
  const [passwordPromptVisible, setPasswordPromptVisible] = useState(false);
  const [passwordPromptFile, setPasswordPromptFile] = useState(null);
  const [passwordPromptAction, setPasswordPromptAction] = useState("");
  const [passwordPromptError, setPasswordPromptError] = useState("");
  const passwordResolveRef = useRef(null);
  const [sharingFile, setSharingFile] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const dashboardStats = useMemo(() => {
    const totalFiles = files.length;
    const protectedFiles = files.filter((item) => item.is_password_protected).length;
    const totalBytes = files.reduce((acc, item) => acc + Number(item.size || 0), 0);
    const totalMB = (totalBytes / (1024 * 1024)).toFixed(2);

    return [
      { label: "Total Files", value: String(totalFiles) },
      { label: "Protected", value: String(protectedFiles) },
      { label: "Storage", value: `${totalMB} MB` },
      { label: "Recent Sync", value: loading ? "Syncing..." : "Up to date" },
    ];
  }, [files, loading]);

  async function loadFiles(searchTerm = "") {
    setLoading(true);
    setError("");

    try {
      const { data } = await fetchFiles(searchTerm);
      setFiles(data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to load files.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadFiles();
  }, []);

  async function handleDelete(fileId) {
    setDeletingId(fileId);
    try {
      await deleteFile(fileId);
      setFiles((prev) => prev.filter((item) => item.id !== fileId));
      if (selectedFile?.id === fileId) {
        setSelectedFile(null);
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Delete failed.");
    } finally {
      setDeletingId(null);
    }
  }

  function handleUploadSuccess(uploaded) {
    setFiles((prev) => [uploaded, ...prev]);
  }

  async function handleSearch(event) {
    event.preventDefault();
    await loadFiles(search);
  }

  async function requestFilePassword(file, actionLabel) {
    if (!file.is_password_protected) {
      return "";
    }

    // Show in-page password prompt and return a promise resolved when user submits
    return await new Promise((resolve) => {
      passwordResolveRef.current = resolve;
      setPasswordPromptError("");
      setPasswordPromptFile(file);
      setPasswordPromptAction(actionLabel);
      setPasswordPromptVisible(true);
    });
  }

  async function handlePasswordPromptConfirm(password) {
    if (!passwordPromptFile) {
      return;
    }

    try {
      await verifyFileAccess(passwordPromptFile.id, password);
      setPasswordPromptVisible(false);
      setSelectedFilePassword(password);
      // resolve with provided password
      passwordResolveRef.current && passwordResolveRef.current(password);
    } catch (err) {
      setPasswordPromptError(err.response?.data?.message || "Invalid password.");
      // keep modal open for retry
    }
  }

  function handlePasswordPromptCancel() {
    setPasswordPromptVisible(false);
    passwordResolveRef.current && passwordResolveRef.current(null);
  }

  async function handleDownload(file) {
    try {
      const password = await requestFilePassword(file, "download");
      if (password === null) {
        return;
      }

      const response = await downloadFile(file.id, password);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.download = file.original_name;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Download failed.");
    }
  }

  async function handlePreview(file) {
    try {
      const password = await requestFilePassword(file, "preview");
      if (password === null) {
        return;
      }

      setSelectedFile(file);
      setSelectedFilePassword(password || "");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Preview authorization failed.");
    }
  }

  return (
    <main className="dashboard-page">
      <Navbar />
      <Hero3D />

      <section className="kpi-grid" aria-label="Dashboard summary">
        {dashboardStats.map((stat) => (
          <article key={stat.label} className="card kpi-card">
            <p className="kpi-label">{stat.label}</p>
            <p className="kpi-value">{stat.value}</p>
          </article>
        ))}
      </section>

      <section className="dashboard-layout">
        <UploadForm onUploadSuccess={handleUploadSuccess} />

        <section className="card files-panel">
          <div className="files-header">
            <h3>Your Files</h3>
            <form onSubmit={handleSearch} className="search-form">
              <input
                type="text"
                placeholder="Search filename..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              <button type="submit">Search</button>
            </form>
          </div>

          {loading && <p className="subtle">Loading files...</p>}
          {error && <p className="error-text">{error}</p>}
          {!loading && !error && (
            <FileList
              files={files}
              onPreview={handlePreview}
              onDelete={handleDelete}
              onDownload={handleDownload}
              onShare={setSharingFile}
              deletingId={deletingId}
            />
          )}
        </section>
      </section>

      {selectedFile && (
        <FilePreviewModal
          file={selectedFile}
          accessPassword={selectedFilePassword}
          onDownload={() => handleDownload(selectedFile)}
          onClose={() => {
            setSelectedFile(null);
            setSelectedFilePassword("");
          }}
        />
      )}

      <PasswordPromptModal
        file={passwordPromptFile}
        actionLabel={passwordPromptAction}
        visible={passwordPromptVisible}
        onConfirm={handlePasswordPromptConfirm}
        onCancel={handlePasswordPromptCancel}
        error={passwordPromptError}
      />

      {sharingFile && (
        <ShareLinkModal file={sharingFile} onClose={() => setSharingFile(null)} />
      )}
    </main>
  );
}
