import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  downloadSharedFile,
  fetchPublicShareInfo,
  fetchSharedPreviewBlob,
  fetchSharedText,
  verifyPublicSharePassword,
} from "../api/shares";
import { useAuth } from "../context/AuthContext";
import { convertDocxBlobToHtml, isDocxFile } from "../utils/docxPreview";

export default function SharedFilePage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const [share, setShare] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [password, setPassword] = useState("");
  const [verifiedPassword, setVerifiedPassword] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [textContent, setTextContent] = useState("");
  const [docxHtml, setDocxHtml] = useState("");

  const needsPassword = Boolean(share?.requires_password);

  const canAttemptOpen = useMemo(() => {
    if (!share) return false;
    if (share.is_public && !needsPassword) return true;
    if (needsPassword && verifiedPassword) return true;
    if (!share.is_public && isAuthenticated) return true;
    return false;
  }, [share, needsPassword, verifiedPassword, isAuthenticated]);

  useEffect(() => {
    async function loadInfo() {
      try {
        const { data } = await fetchPublicShareInfo(token);
        setShare(data);
      } catch (requestError) {
        setError(requestError.response?.data?.message || "Unable to load shared file.");
      } finally {
        setLoading(false);
      }
    }

    loadInfo();
  }, [token]);

  useEffect(() => {
    let objectUrl = "";

    async function loadPreview() {
      if (!share || !canAttemptOpen || share.filetype === "text") {
        return;
      }

      try {
        setError("");
        setMediaUrl("");
        setDocxHtml("");

        if (share.filetype === "office" && isDocxFile(share)) {
          const { data } = await fetchSharedPreviewBlob(token, verifiedPassword);
          const html = await convertDocxBlobToHtml(data);
          setDocxHtml(html);
          return;
        }

        const { data } = await fetchSharedPreviewBlob(token, verifiedPassword);
        objectUrl = window.URL.createObjectURL(new Blob([data], { type: share.mime_type }));
        setMediaUrl(objectUrl);
      } catch (requestError) {
        setError(requestError.response?.data?.message || "Preview unavailable.");
      }
    }

    loadPreview();

    return () => {
      if (objectUrl) {
        window.URL.revokeObjectURL(objectUrl);
      }
    };
  }, [share, token, verifiedPassword, canAttemptOpen]);

  useEffect(() => {
    async function loadText() {
      if (!share || !canAttemptOpen || share.filetype !== "text") {
        return;
      }

      try {
        const { data } = await fetchSharedText(token, verifiedPassword);
        setTextContent(data.content || "");
      } catch (requestError) {
        setError(requestError.response?.data?.message || "Text preview unavailable.");
      }
    }

    loadText();
  }, [share, token, verifiedPassword, canAttemptOpen]);

  async function handlePasswordVerify(event) {
    event.preventDefault();
    setError("");

    try {
      await verifyPublicSharePassword(token, password);
      setVerifiedPassword(password);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Password verification failed.");
    }
  }

  async function handleDownload() {
    try {
      const { data } = await downloadSharedFile(token, verifiedPassword);
      const url = window.URL.createObjectURL(new Blob([data], { type: share.mime_type }));
      const link = document.createElement("a");
      link.href = url;
      link.download = share.filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Download failed.");
    }
  }

  if (loading) {
    return <main className="auth-page"><p>Loading shared file...</p></main>;
  }

  if (!share) {
    return (
      <main className="auth-page">
        <div className="card auth-card">
          <h2>Shared File</h2>
          <p className="error-text">{error || "Share not found."}</p>
          <button type="button" onClick={() => navigate("/")}>Back</button>
        </div>
      </main>
    );
  }

  return (
    <main className="dashboard-page">
      <section className="hero-3d">
        <div className="hero-3d-inner">
          <div className="orb orb-large orb-spin" />
          <div className="orb orb-small orb-spin-reverse" />
          <div className="hero-3d-content">
            <h1>Shared preview access</h1>
            <p className="subtle">Open files securely through controlled links.</p>
          </div>
        </div>
      </section>

      <section className="card files-panel">
        <h3>Shared File: {share.filename}</h3>
        <p className="subtle">Type: {share.filetype}</p>
        <p className="subtle">Visibility: {share.is_public ? "Public" : "Private"}</p>
        <p className="subtle">Expires: {share.expires_at ? new Date(share.expires_at).toLocaleString() : "Never"}</p>

        {!share.is_public && !isAuthenticated && !needsPassword && (
          <p className="error-text">This is a private link. Login required.</p>
        )}

        {needsPassword && !verifiedPassword && (
          <form onSubmit={handlePasswordVerify} className="share-password-form">
            <label htmlFor="sharePwd">Enter share password</label>
            <input
              id="sharePwd"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
            <button type="submit">Verify Password</button>
          </form>
        )}

        {error && <p className="error-text">{error}</p>}

        {canAttemptOpen && (
          <>
            {share.filetype === "office" && docxHtml && (
              <div className="preview-docx" dangerouslySetInnerHTML={{ __html: docxHtml }} />
            )}
            {share.filetype === "image" && mediaUrl && (
              <img className="preview-image" src={mediaUrl} alt={share.filename} />
            )}
            {share.filetype === "pdf" && mediaUrl && (
              <iframe className="preview-frame" src={mediaUrl} title={share.filename} />
            )}
            {share.filetype === "video" && mediaUrl && (
              <video className="preview-video" src={mediaUrl} controls />
            )}
            {share.filetype === "text" && (
              <pre className="preview-text">{textContent}</pre>
            )}

            <button type="button" onClick={handleDownload}>Download</button>
          </>
        )}
      </section>
    </main>
  );
}
