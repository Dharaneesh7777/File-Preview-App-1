import { useEffect, useRef } from "react";

export default function PasswordPromptModal({ file, actionLabel, visible, onConfirm, onCancel, error }) {
  const inputRef = useRef(null);

  useEffect(() => {
    if (visible && inputRef.current) {
      setTimeout(() => inputRef.current.focus(), 120);
    }
  }, [visible]);

  if (!visible || !file) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal password-modal">
        <div className="modal-head">
          <div className="modal-title-wrap">
            <h3 className="modal-title">Enter password to {actionLabel}</h3>
            <p className="modal-sub" title={file.original_name}>
              "{file.original_name}"
            </p>
          </div>
          <div className="modal-actions">
            <button type="button" className="ghost-btn modal-close" onClick={onCancel} aria-label="Cancel">
              Cancel
            </button>
          </div>
        </div>

        <div className="modal-body">
          <label className="label">Password</label>
          <input
            ref={inputRef}
            type="password"
            placeholder="Enter file password"
            className="text-input password-input"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                onConfirm(e.target.value);
              }
            }}
            aria-label="File password"
          />
          {error && <p className="error-text">{error}</p>}
        </div>

        <div className="modal-foot">
          <button type="button" className="ghost-btn" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="primary-btn" onClick={() => onConfirm(inputRef.current?.value || "")}>OK</button>
        </div>
      </div>
    </div>
  );
}
