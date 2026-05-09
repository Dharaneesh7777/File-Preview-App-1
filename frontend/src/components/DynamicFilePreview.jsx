import { useCallback, useEffect, useMemo, useState } from "react";
import { convertDocxBlobToHtml, getFileExtension } from "../utils/docxPreview";
import { createSignedPreviewLink, fetchPreviewBlob, fetchTextPreview } from "../api/files";

function resolveKind(file) {
  const ext = getFileExtension(file.original_name);

  if (file.file_type === "image") return "image";
  if (file.file_type === "pdf") return "pdf";
  if (file.file_type === "video") return "video";
  if (file.file_type === "audio") return "audio";
  if (file.file_type === "code") return "code";
  if (file.file_type === "markdown") return "markdown";
  if (file.file_type === "csv") return "csv";
  if (file.file_type === "office" && ext === "docx") return "docx";
  if (file.file_type === "office") return "office";
  if (file.file_type === "archive") return "archive";
  if (file.file_type === "epub") return "epub";
  if (file.file_type === "text") return "text";
  return "unsupported";
}

async function highlightCode(code, language) {
  // Simple syntax highlighting fallback without external dependencies
  // In production, you'd use highlight.js or prism for better results
  const lines = code.split("\n").map((line) => {
    // Basic keyword highlighting
    return line
      .replace(/\b(function|const|let|var|return|if|else|for|while|class|import|export|from|async|await)\b/g, '<span class="hljs-keyword">$1</span>')
      .replace(/(['"`])([^'"]*)\1/g, '<span class="hljs-string">$&</span>')
      .replace(/\b(\d+)\b/g, '<span class="hljs-number">$1</span>');
  });
  return lines.join("\n");
}

async function renderMarkdown(text) {
  // Simple markdown fallback - just escape HTML and add basic formatting
  let html = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  // Headers
  html = html.replace(/^### (.*?)$/gm, "<h3>$1</h3>");
  html = html.replace(/^## (.*?)$/gm, "<h2>$1</h2>");
  html = html.replace(/^# (.*?)$/gm, "<h1>$1</h1>");

  // Bold and italic
  html = html.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/\*(.*?)\*/g, "<em>$1</em>");

  // Links
  html = html.replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2">$1</a>');

  // Lists
  html = html.replace(/^\* (.*?)$/gm, "<li>$1</li>");
  html = html.replace(/^- (.*?)$/gm, "<li>$1</li>");
  html = html.replace(/(<li>.*?<\/li>)/s, "<ul>$1</ul>");

  // Code blocks
  html = html.replace(/```(.*?)```/gs, "<pre><code>$1</code></pre>");

  // Line breaks
  html = html.replace(/\n\n/g, "</p><p>");
  html = html.replace(/\n/g, "<br />");

  return `<p>${html}</p>`;
}

function parseCSV(text) {
  const lines = text.trim().split(/\r?\n/);
  if (lines.length === 0) return { headers: [], rows: [] };

  const headers = lines[0].split(",").map((h) => h.trim());
  const rows = lines.slice(1).map((line) =>
    line.split(",").map((cell) => cell.trim())
  );

  return { headers, rows };
}

export default function DynamicFilePreview({ file, accessPassword }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [textContent, setTextContent] = useState("");
  const [htmlContent, setHtmlContent] = useState("");
  const [highlightedCode, setHighlightedCode] = useState("");
  const [docxHtml, setDocxHtml] = useState("");
  const [officeSourceUrl, setOfficeSourceUrl] = useState("");
  const [csvData, setCsvData] = useState(null);
  const [officeViewerProvider, setOfficeViewerProvider] = useState("microsoft");

  const publicBackendBase = (import.meta.env.VITE_PUBLIC_BACKEND_URL || "").trim();
  const kind = useMemo(() => resolveKind(file), [file]);

  const viewerUrl = useMemo(() => {
    if (!officeSourceUrl) return "";
    const encoded = encodeURIComponent(officeSourceUrl);
    if (officeViewerProvider === "google") {
      return `https://docs.google.com/gview?url=${encoded}&embedded=true`;
    }
    return `https://view.officeapps.live.com/op/embed.aspx?src=${encoded}`;
  }, [officeSourceUrl, officeViewerProvider]);

  const withPublicBase = useCallback((sourceUrl) => {
    if (!publicBackendBase) return sourceUrl;
    try {
      const current = new URL(sourceUrl);
      const publicBase = new URL(publicBackendBase);
      current.protocol = publicBase.protocol;
      current.host = publicBase.host;
      return current.toString();
    } catch {
      return sourceUrl;
    }
  }, [publicBackendBase]);

  useEffect(() => {
    let objectUrl = "";

    async function load() {
      setLoading(true);
      setError("");
      setTextContent("");
      setMediaUrl("");
      setOfficeSourceUrl("");
      setHtmlContent("");
      setHighlightedCode("");
      setDocxHtml("");
      setCsvData(null);
      setOfficeViewerProvider("microsoft");

      try {
        const ext = getFileExtension(file.original_name);

        // Text / Plain text files
        if (kind === "text" || kind === "code") {
          const { data } = await fetchTextPreview(file.id, accessPassword);
          const content = data.content || "";

          if (kind === "code") {
            const highlighted = await highlightCode(content, ext);
            setHighlightedCode(highlighted);
          } else {
            setTextContent(content);
          }
          return;
        }

        // Markdown
        if (kind === "markdown") {
          const { data } = await fetchTextPreview(file.id, accessPassword);
          const html = await renderMarkdown(data.content || "");
          setHtmlContent(html);
          return;
        }

        // CSV
        if (kind === "csv") {
          const { data } = await fetchTextPreview(file.id, accessPassword);
          const parsed = parseCSV(data.content || "");
          setCsvData(parsed);
          return;
        }

        // Office documents
        if (kind === "docx") {
          const response = await fetchPreviewBlob(file.id, accessPassword);
          const html = await convertDocxBlobToHtml(response.data);
          setDocxHtml(html);
          return;
        }

        if (kind === "office") {
          // Use external viewer for all office documents
          const { data } = await createSignedPreviewLink(file.id, accessPassword, 10);
          setOfficeSourceUrl(withPublicBase(data.signedUrl));
          return;
        }

        // Image / PDF / Video / Audio
        if (["image", "pdf", "video", "audio"].includes(kind)) {
          const response = await fetchPreviewBlob(file.id, accessPassword);
          objectUrl = window.URL.createObjectURL(
            new Blob([response.data], { type: file.mime_type })
          );
          setMediaUrl(objectUrl);
          return;
        }

        // Archive / EPUB - show download message
        if (["archive", "epub"].includes(kind)) {
          setError(`This ${kind} file cannot be previewed in the browser.`);
          return;
        }

        setError("Preview not available for this file type.");
      } catch (requestError) {
        setError(requestError.response?.data?.message || "Failed to load preview.");
      } finally {
        setLoading(false);
      }
    }

    load();

    return () => {
      if (objectUrl) window.URL.revokeObjectURL(objectUrl);
    };
  }, [file, accessPassword, kind, withPublicBase]);

  if (loading) {
    return <p>Loading preview...</p>;
  }

  if (error) {
    return (
      <div>
        <p className="error-text">{error}</p>
        <p className="subtle">Use download as an alternative.</p>
      </div>
    );
  }

  // Image
  if (kind === "image") {
    return <img src={mediaUrl} alt={file.original_name} className="preview-image" />;
  }

  // PDF
  if (kind === "pdf") {
    return <iframe title={file.original_name} src={mediaUrl} className="preview-frame" />;
  }

  // Video
  if (kind === "video") {
    return (
      <video src={mediaUrl} controls className="preview-video">
        Your browser does not support this video type.
      </video>
    );
  }

  // Audio
  if (kind === "audio") {
    return (
      <div>
        <audio src={mediaUrl} controls className="preview-audio" />
        <p className="subtle">Audio player</p>
      </div>
    );
  }

  // Code
  if (kind === "code" && highlightedCode) {
    return (
      <pre className="preview-code">
        <code dangerouslySetInnerHTML={{ __html: highlightedCode }} />
      </pre>
    );
  }

  // Markdown
  if (kind === "markdown" && htmlContent) {
    return (
      <div className="preview-markdown" dangerouslySetInnerHTML={{ __html: htmlContent }} />
    );
  }

  // CSV
  if (kind === "csv" && csvData) {
    return (
      <div className="preview-csv">
        <table>
          <thead>
            <tr>
              {csvData.headers.map((h, i) => (
                <th key={i}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {csvData.rows.map((row, i) => (
              <tr key={i}>
                {row.map((cell, j) => (
                  <td key={j}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (kind === "docx" && docxHtml) {
    return <div className="preview-docx" dangerouslySetInnerHTML={{ __html: docxHtml }} />;
  }

  // Office documents
  if (kind === "office") {
    const isLocalhostOrPrivate = 
      publicBackendBase.includes("localhost") || 
      publicBackendBase.includes("127.0.0.1") ||
      publicBackendBase.includes("192.168.") ||
      !publicBackendBase;

    if (isLocalhostOrPrivate) {
      return (
        <div style={{ padding: "1rem" }}>
          <div style={{ 
            padding: "1.2rem", 
            backgroundColor: "rgba(94, 234, 212, 0.08)",
            border: "1px solid rgba(94, 234, 212, 0.3)",
            borderRadius: "8px",
            marginBottom: "1rem"
          }}>
            <p style={{ 
              margin: "0 0 0.8rem 0", 
              fontWeight: "600", 
              color: "var(--ink)",
              fontSize: "1rem"
            }}>
              📋 Office Preview Setup Required
            </p>
            <p style={{ 
              margin: "0 0 0.8rem 0", 
              color: "var(--ink)", 
              fontSize: "0.95rem",
              lineHeight: "1.5",
              opacity: "0.85"
            }}>
              Office document previews need a public HTTPS URL. For local development, use ngrok:
            </p>
            <ol style={{ 
              margin: "0.5rem 0 0 1.2rem", 
              color: "var(--ink)", 
              fontSize: "0.9rem",
              lineHeight: "1.7",
              opacity: "0.9"
            }}>
              <li style={{ marginBottom: "0.5rem" }}>
                <code style={{
                  backgroundColor: "rgba(0,0,0,0.04)", 
                  padding: "4px 8px", 
                  borderRadius: "4px",
                  fontFamily: "monospace",
                  fontSize: "0.85rem"
                }}>npm install -g ngrok</code>
              </li>
              <li style={{ marginBottom: "0.5rem" }}>
                <code style={{
                  backgroundColor: "rgba(0,0,0,0.04)", 
                  padding: "4px 8px", 
                  borderRadius: "4px",
                  fontFamily: "monospace",
                  fontSize: "0.85rem"
                }}>ngrok http 5000</code>
              </li>
              <li style={{ marginBottom: "0.5rem" }}>
                Copy the HTTPS URL (e.g., <code style={{
                  backgroundColor: "rgba(0,0,0,0.04)", 
                  padding: "4px 8px", 
                  borderRadius: "4px",
                  fontFamily: "monospace",
                  fontSize: "0.85rem"
                }}>https://abc123.ngrok.io</code>)
              </li>
              <li>
                Add to frontend <code style={{
                  backgroundColor: "rgba(0,0,0,0.04)", 
                  padding: "4px 8px", 
                  borderRadius: "4px",
                  fontFamily: "monospace",
                  fontSize: "0.85rem"
                }}>.env</code>: <code style={{
                  backgroundColor: "rgba(0,0,0,0.04)", 
                  padding: "4px 8px", 
                  borderRadius: "4px",
                  fontFamily: "monospace",
                  fontSize: "0.85rem"
                }}>VITE_PUBLIC_BACKEND_URL=https://abc123.ngrok.io</code>
              </li>
            </ol>
          </div>
          <p style={{
            textAlign: "center",
            color: "var(--ink)",
            opacity: "0.75",
            fontSize: "0.9rem"
          }}>
            💾 For now, use <strong>Download</strong> to save the file locally
          </p>
        </div>
      );
    }

    return (
      <>
        <iframe
          title={file.original_name}
          src={viewerUrl}
          className="preview-frame"
          onError={() =>
            setOfficeViewerProvider((prev) => (prev === "microsoft" ? "google" : prev))
          }
        />
        <div className="file-actions" style={{ marginTop: "0.7rem" }}>
          <button
            type="button"
            className="ghost-btn"
            onClick={() => setOfficeViewerProvider("microsoft")}
            disabled={officeViewerProvider === "microsoft"}
          >
            Microsoft Viewer
          </button>
          <button
            type="button"
            className="ghost-btn"
            onClick={() => setOfficeViewerProvider("google")}
            disabled={officeViewerProvider === "google"}
          >
            Google Viewer
          </button>
        </div>
        <p className="subtle">Using external viewers for office documents.</p>
      </>
    );
  }

  // Plain text
  if (kind === "text") {
    return <pre className="preview-text">{textContent}</pre>;
  }

  return <p className="subtle">Preview unavailable.</p>;
}
