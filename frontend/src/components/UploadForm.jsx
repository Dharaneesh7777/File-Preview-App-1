import { useState } from "react";
import { uploadFile } from "../api/files";

const acceptedTypes = [
  "image/*",
  "application/pdf",
  ".doc",
  ".docx",
  ".xls",
  ".xlsx",
  ".ppt",
  ".pptx",
  "video/mp4",
  "video/webm",
  "video/ogg",
  "text/plain",
].join(",");

export default function UploadForm({ onUploadSuccess }) {
  const [file, setFile] = useState(null);
  const [filePassword, setFilePassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    if (!file) {
      setError("Please select a file first.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const { data } = await uploadFile(file, filePassword.trim());
      onUploadSuccess(data);
      setFile(null);
      setFilePassword("");
      event.target.reset();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Upload failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="card upload-form" onSubmit={handleSubmit}>
      <h3>Upload a File</h3>
      <p className="subtle">Supported: images, PDFs, videos, text, Word, Excel, and PowerPoint</p>
      <input
        type="file"
        accept={acceptedTypes}
        onChange={(event) => setFile(event.target.files?.[0] || null)}
      />
      <label htmlFor="filePassword">Optional file password</label>
      <input
        id="filePassword"
        type="password"
        minLength={6}
        placeholder="Leave empty for no password"
        value={filePassword}
        onChange={(event) => setFilePassword(event.target.value)}
      />
      {error && <p className="error-text">{error}</p>}
      <button type="submit" disabled={loading}>
        {loading ? "Uploading..." : "Upload"}
      </button>

      <section className="card upgrade onboarding-card">
        <h4>Quick onboarding</h4>
        <ul>
          <li>Upload files and preview directly from dashboard.</li>
          <li>Add a file password for extra access control.</li>
          <li>Use Share to generate expiring links.</li>
        </ul>
      </section>
    </form>
  );
}
