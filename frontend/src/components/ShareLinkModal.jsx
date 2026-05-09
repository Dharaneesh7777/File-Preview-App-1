import { useCallback, useEffect, useMemo, useState } from "react";
import { createShareLink, deleteShareLink, fetchFileShareLinks } from "../api/shares";

const expiryOptions = [
  { label: "Never", value: "never" },
  { label: "1 hour", value: "1h" },
  { label: "1 day", value: "1d" },
  { label: "Custom", value: "custom" },
];

function buildExpiryValue(option, customDateTime) {
  const now = Date.now();

  if (option === "never") {
    return null;
  }

  if (option === "1h") {
    return new Date(now + 60 * 60 * 1000).toISOString();
  }

  if (option === "1d") {
    return new Date(now + 24 * 60 * 60 * 1000).toISOString();
  }

  if (option === "custom" && customDateTime) {
    return new Date(customDateTime).toISOString();
  }

  return null;
}

export default function ShareLinkModal({ file, onClose }) {
  const [isPublic, setIsPublic] = useState(true);
  const [expiryPreset, setExpiryPreset] = useState("1d");
  const [customExpiry, setCustomExpiry] = useState("");
  const [sharePassword, setSharePassword] = useState("");
  const [links, setLinks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [createdLink, setCreatedLink] = useState("");

  const appBase = useMemo(() => window.location.origin, []);

  const loadLinks = useCallback(async () => {
    try {
      const { data } = await fetchFileShareLinks(file.id);
      setLinks(data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Failed to load share links.");
    }
  }, [file.id]);

  useEffect(() => {
    loadLinks();
  }, [loadLinks]);

  async function handleGenerate(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const expiresAt = buildExpiryValue(expiryPreset, customExpiry);
      const { data } = await createShareLink({
        fileId: file.id,
        isPublic,
        expiresAt,
        password: sharePassword.trim(),
      });

      const publicUrl = `${appBase}/share/${data.token}`;
      setCreatedLink(publicUrl);
      setSharePassword("");
      await loadLinks();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Failed to create share link.");
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(shareId) {
    try {
      await deleteShareLink(shareId);
      await loadLinks();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Delete share link failed.");
    }
  }

  async function handleCopy(link) {
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      setError("Copy failed. Please copy manually.");
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal">
        <div className="modal-head">
          <h3>Share {file.original_name}</h3>
          <button type="button" className="ghost-btn" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="preview-container share-modal-content">
          <form className="card share-form" onSubmit={handleGenerate}>
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(event) => setIsPublic(event.target.checked)}
              />
              Public link (anyone with link can open)
            </label>

            <label htmlFor="expiryPreset">Expiry</label>
            <select
              id="expiryPreset"
              value={expiryPreset}
              onChange={(event) => setExpiryPreset(event.target.value)}
            >
              {expiryOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            {expiryPreset === "custom" && (
              <input
                type="datetime-local"
                value={customExpiry}
                onChange={(event) => setCustomExpiry(event.target.value)}
                required
              />
            )}

            <label htmlFor="sharePassword">Optional share password</label>
            <input
              id="sharePassword"
              type="password"
              minLength={6}
              value={sharePassword}
              onChange={(event) => setSharePassword(event.target.value)}
              placeholder="Leave empty for no password"
            />

            {error && <p className="error-text">{error}</p>}

            <button type="submit" disabled={loading}>
              {loading ? "Generating..." : "Generate Link"}
            </button>
          </form>

          {createdLink && (
            <section className="card share-result">
              <h4>Generated Link</h4>
              <p className="share-url">{createdLink}</p>
              <button type="button" className="ghost-btn" onClick={() => handleCopy(createdLink)}>
                Copy Link
              </button>
            </section>
          )}

          <section className="card share-links-list">
            <h4>Existing Links</h4>
            {!links.length && <p className="subtle">No share links created yet.</p>}
            {links.map((link) => {
              const full = `${appBase}/share/${link.token}`;
              return (
                <article key={link.id} className="share-row">
                  <p className="share-url">{full}</p>
                  <p className="subtle">
                    {link.is_public ? "Public" : "Private"} | {link.is_password_protected ? "Password" : "No password"}
                  </p>
                  <p className="subtle">
                    Expires: {link.expires_at ? new Date(link.expires_at).toLocaleString() : "Never"}
                  </p>
                  <div className="file-actions">
                    <button type="button" className="ghost-btn" onClick={() => handleCopy(full)}>
                      Copy
                    </button>
                    <button type="button" className="danger-btn" onClick={() => handleDelete(link.id)}>
                      Delete
                    </button>
                  </div>
                </article>
              );
            })}
          </section>
        </div>
      </div>
    </div>
  );
}
