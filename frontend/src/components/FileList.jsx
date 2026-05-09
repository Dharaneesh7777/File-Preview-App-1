function formatBytes(bytes) {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / k ** i).toFixed(2))} ${sizes[i]}`;
}

function toTypeLabel(fileType) {
  return String(fileType || "other").toUpperCase();
}

export default function FileList({
  files,
  onPreview,
  onDelete,
  onDownload,
  onShare,
  deletingId,
}) {
  if (!files.length) {
    return <p className="subtle">No files found yet.</p>;
  }

  return (
    <div className="file-grid">
      {files.map((file) => (
        <article className="card file-card" key={file.id}>
          <div className="file-card-head">
            <h4 title={file.original_name}>{file.original_name}</h4>
            <span className="type-pill">{toTypeLabel(file.file_type)}</span>
          </div>
          <p className="subtle">Type: {file.file_type}</p>
          <p className="subtle">
            Protection: {file.is_password_protected ? "Password required" : "Owner only"}
          </p>
          <p className="subtle">Size: {formatBytes(Number(file.size))}</p>
          <p className="subtle">Uploaded: {new Date(file.upload_date).toLocaleString()}</p>
          <div className="file-actions">
            <button type="button" className="action-primary" onClick={() => onPreview(file)}>
              Preview
            </button>
            <button type="button" className="ghost-btn" onClick={() => onShare(file)}>
              Share
            </button>
            <button type="button" className="ghost-btn" onClick={() => onDownload(file)}>
              Download
            </button>
            <button
              type="button"
              className="danger-btn"
              onClick={() => onDelete(file.id)}
              disabled={deletingId === file.id}
            >
              {deletingId === file.id ? "Deleting..." : "Delete"}
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}
