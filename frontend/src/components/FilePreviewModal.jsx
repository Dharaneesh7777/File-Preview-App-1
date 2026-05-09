import DynamicFilePreview from "./DynamicFilePreview";

export default function FilePreviewModal({ file, accessPassword, onClose, onDownload }) {
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal">
        <div className="modal-head">
          <h3>{file.original_name}</h3>
          <div className="file-actions">
            <button type="button" className="ghost-btn" onClick={onDownload}>
              Download
            </button>
            <button type="button" className="ghost-btn" onClick={onClose}>
              Close
            </button>
          </div>
        </div>

        <div className="preview-container">
          <DynamicFilePreview file={file} accessPassword={accessPassword} />
        </div>
      </div>
    </div>
  );
}
