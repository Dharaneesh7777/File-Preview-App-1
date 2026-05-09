const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const env = require("../config/env");
const {
  createFileRecord,
  getUserFiles,
  getUserFileById,
  deleteUserFileById,
} = require("../services/fileService");
const { uploadDir } = require("../middleware/upload");
const { encryptBufferToFile, decryptFileToBuffer } = require("../services/cryptoService");

const OFFICE_MIME_TYPES = new Set([
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
]);

const TEXT_MIME_TYPES = new Set([
  "text/plain",
  "text/html",
  "text/css",
  "text/javascript",
  "text/xml",
  "text/csv",
  "application/json",
  "application/javascript",
  "application/x-javascript",
  "application/xml",
]);

const AUDIO_MIME_TYPES = new Set([
  "audio/mpeg",
  "audio/wav",
  "audio/ogg",
  "audio/webm",
  "audio/mp4",
]);

const CODE_EXTENSIONS = new Set([
  "js", "ts", "jsx", "tsx", "py", "java", "cpp", "c", "php",
  "rb", "go", "rs", "swift", "kt", "scala", "sh", "bash", "sql"
]);

const MARKDOWN_EXTENSIONS = new Set(["md", "markdown", "mdown", "mkd"]);

const ARCHIVE_MIME_TYPES = new Set([
  "application/zip",
  "application/x-rar-compressed",
  "application/x-7z-compressed",
  "application/gzip",
]);

const PREVIEWABLE_TYPES = new Set([
  "image", "pdf", "video", "text", "office", "audio", "code", "markdown", "csv"
]);

function getExtension(filename = "") {
  const parts = (filename || "").toLowerCase().split(".");
  return parts.length > 1 ? parts[parts.length - 1] : "";
}

function resolveFileType(mimeType, filename = "") {
  const ext = getExtension(filename);

  // Images
  if (mimeType.startsWith("image/")) return "image";

  // PDF
  if (mimeType === "application/pdf") return "pdf";

  // Office documents
  if (OFFICE_MIME_TYPES.has(mimeType)) return "office";

  // Video
  if (mimeType.startsWith("video/")) return "video";
  if (["mp4", "webm", "mov", "mkv", "avi", "flv"].includes(ext)) return "video";

  // Audio
  if (AUDIO_MIME_TYPES.has(mimeType)) return "audio";
  if (["mp3", "wav", "ogg", "webm", "m4a", "flac"].includes(ext)) return "audio";

  // Markdown
  if (MARKDOWN_EXTENSIONS.has(ext)) return "markdown";

  // Code
  if (CODE_EXTENSIONS.has(ext)) return "code";
  if (["json", "yaml", "yml", "html", "css", "xml", "env"].includes(ext)) return "code";

  // CSV
  if (ext === "csv" || mimeType === "text/csv") return "csv";

  // SVG as image
  if (ext === "svg" || mimeType === "image/svg+xml") return "image";

  // Archives
  if (ARCHIVE_MIME_TYPES.has(mimeType)) return "archive";
  if (["zip", "rar", "7z", "tar", "gz"].includes(ext)) return "archive";

  // EPUB
  if (ext === "epub" || mimeType === "application/epub+zip") return "epub";

  // Text (general)
  if (TEXT_MIME_TYPES.has(mimeType) || mimeType.startsWith("text/")) return "text";

  return "other";
}

function parseFileId(fileIdValue) {
  const fileId = Number(fileIdValue);
  if (!Number.isInteger(fileId) || fileId < 1) {
    return null;
  }
  return fileId;
}

function getProvidedPassword(req) {
  const fromHeader = req.headers["x-file-password"];
  const fromBody = req.body?.password;
  const value = typeof fromHeader === "string" ? fromHeader : fromBody;
  return typeof value === "string" ? value : "";
}

async function ensurePasswordAccess(req, res, file) {
  if (!file.password_hash) {
    return true;
  }

  const supplied = getProvidedPassword(req);
  if (!supplied) {
    res.status(401).json({
      message: "This file is password protected.",
      requiresPassword: true,
    });
    return false;
  }

  const isValid = await bcrypt.compare(supplied, file.password_hash);
  if (!isValid) {
    res.status(403).json({ message: "Invalid file password.", requiresPassword: true });
    return false;
  }

  return true;
}

async function loadFileBuffer(file) {
  const targetPath = path.resolve(file.file_path);
  if (!file.is_encrypted || !file.encryption_key || !file.iv) {
    return fs.readFileSync(targetPath);
  }

  return decryptFileToBuffer({
    filePath: targetPath,
    wrappedFileKey: file.encryption_key,
    ivHex: file.iv,
  });
}

function isPreviewable(file) {
  return PREVIEWABLE_TYPES.has(file.file_type);
}

function resolvePublicBaseUrl(req) {
  const configured = String(env.publicBaseUrl || "").trim();
  if (configured) {
    return configured.replace(/\/$/, "");
  }
  return `${req.protocol}://${req.get("host")}`;
}

async function uploadFile(req, res, next) {
  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({ message: "File is required." });
    }

    const fileType = resolveFileType(req.file.mimetype, req.file.originalname);
    const filePassword = typeof req.body?.filePassword === "string" ? req.body.filePassword.trim() : "";

    if (filePassword && filePassword.length < 6) {
      return res
        .status(400)
        .json({ message: "File password must be at least 6 characters long." });
    }

    const randomName = `${Date.now()}-${crypto.randomUUID()}.enc`;
    const encryptedFilePath = path.join(uploadDir, randomName);
    const encryptedResult = await encryptBufferToFile(req.file.buffer, encryptedFilePath);
    const passwordHash = filePassword ? await bcrypt.hash(filePassword, 10) : null;

    const newFile = await createFileRecord({
      userId: req.user.id,
      filename: req.file.originalname,
      filePath: encryptedFilePath,
      fileType,
      mimeType: req.file.mimetype,
      size: req.file.size,
      encryptionKey: encryptedResult.wrappedFileKey,
      iv: encryptedResult.ivHex,
      isEncrypted: true,
      passwordHash,
      storedName: randomName,
    });

    return res.status(201).json(newFile);
  } catch (error) {
    return next(error);
  }
}

async function listFiles(req, res, next) {
  try {
    const search = req.query.search ? String(req.query.search).trim() : "";
    const files = await getUserFiles(req.user.id, search);
    return res.json(files);
  } catch (error) {
    return next(error);
  }
}

async function downloadFile(req, res, next) {
  try {
    const fileId = parseFileId(req.params.id);
    if (!fileId) {
      return res.status(400).json({ message: "Invalid file id." });
    }
    const file = await getUserFileById(req.user.id, fileId);

    if (!file) {
      return res.status(404).json({ message: "File not found." });
    }

    if (!(await ensurePasswordAccess(req, res, file))) {
      return undefined;
    }

    const decrypted = await loadFileBuffer(file);

    res.setHeader("Content-Type", file.mime_type);
    res.setHeader("Content-Disposition", `attachment; filename=\"${file.filename}\"`);
    return res.send(decrypted);
  } catch (error) {
    return next(error);
  }
}

async function previewFile(req, res, next) {
  try {
    const fileId = parseFileId(req.params.id);
    if (!fileId) {
      return res.status(400).json({ message: "Invalid file id." });
    }

    const file = await getUserFileById(req.user.id, fileId);
    if (!file) {
      return res.status(404).json({ message: "File not found." });
    }

    if (!isPreviewable(file)) {
      return res.status(400).json({ message: "Preview not supported for this file type." });
    }

    if (!(await ensurePasswordAccess(req, res, file))) {
      return undefined;
    }

    const decrypted = await loadFileBuffer(file);

    res.setHeader("Content-Type", file.mime_type);
    return res.send(decrypted);
  } catch (error) {
    return next(error);
  }
}

async function deleteFile(req, res, next) {
  try {
    const fileId = parseFileId(req.params.id);
    if (!fileId) {
      return res.status(400).json({ message: "Invalid file id." });
    }
    const deleted = await deleteUserFileById(req.user.id, fileId);

    if (!deleted) {
      return res.status(404).json({ message: "File not found." });
    }

    const absolutePath = path.resolve(deleted.filepath);
    if (fs.existsSync(absolutePath)) {
      fs.unlinkSync(absolutePath);
    }

    return res.json({ message: "File deleted successfully." });
  } catch (error) {
    return next(error);
  }
}

async function previewTextFile(req, res, next) {
  try {
    const fileId = parseFileId(req.params.id);
    if (!fileId) {
      return res.status(400).json({ message: "Invalid file id." });
    }
    const file = await getUserFileById(req.user.id, fileId);

    if (!file) {
      return res.status(404).json({ message: "File not found." });
    }

    if (file.file_type !== "text") {
      return res.status(400).json({ message: "This file is not a text file." });
    }

    if (!(await ensurePasswordAccess(req, res, file))) {
      return undefined;
    }

    const decrypted = await loadFileBuffer(file);

    const content = decrypted.toString("utf8");
    return res.json({ content });
  } catch (error) {
    return next(error);
  }
}

async function generatePreviewLink(req, res, next) {
  try {
    const fileId = parseFileId(req.params.id);
    if (!fileId) {
      return res.status(400).json({ message: "Invalid file id." });
    }

    const file = await getUserFileById(req.user.id, fileId);
    if (!file) {
      return res.status(404).json({ message: "File not found." });
    }

    if (!isPreviewable(file)) {
      return res.status(400).json({ message: "Preview not supported for this file type." });
    }

    if (!(await ensurePasswordAccess(req, res, file))) {
      return undefined;
    }

    const requestedMinutes = Number(req.body?.expiresInMinutes || 10);
    const expiresInMinutes = Number.isFinite(requestedMinutes)
      ? Math.min(Math.max(requestedMinutes, 1), 60)
      : 10;

    const token = jwt.sign(
      {
        fileId: file.id,
        userId: req.user.id,
        purpose: "preview",
      },
      env.jwtSecret,
      { expiresIn: `${expiresInMinutes}m` }
    );

    const publicBase = resolvePublicBaseUrl(req);
    const signedUrl = `${publicBase}/uploads/signed/${encodeURIComponent(token)}`;
    const expiresAt = new Date(Date.now() + expiresInMinutes * 60 * 1000).toISOString();

    return res.json({
      signedUrl,
      expiresAt,
      expiresInMinutes,
      fileType: file.file_type,
      mimeType: file.mime_type,
    });
  } catch (error) {
    return next(error);
  }
}

async function serveSignedPreview(req, res, next) {
  try {
    let payload;
    try {
      payload = jwt.verify(req.params.token, env.jwtSecret);
    } catch (error) {
      return res.status(401).json({ message: "Invalid or expired preview link." });
    }

    if (!payload || payload.purpose !== "preview") {
      return res.status(401).json({ message: "Invalid preview token." });
    }

    const file = await getUserFileById(payload.userId, payload.fileId);
    if (!file) {
      return res.status(404).json({ message: "File not found." });
    }

    if (!isPreviewable(file)) {
      return res.status(400).json({ message: "Preview not supported for this file type." });
    }

    const buffer = await loadFileBuffer(file);
    res.setHeader("Content-Type", file.mime_type);
    res.setHeader("Content-Disposition", `inline; filename=\"${file.filename}\"`);
    res.setHeader("Cache-Control", "private, max-age=60");
    return res.send(buffer);
  } catch (error) {
    return next(error);
  }
}

async function verifyFileAccess(req, res, next) {
  try {
    const fileId = parseFileId(req.params.id);
    if (!fileId) {
      return res.status(400).json({ message: "Invalid file id." });
    }

    const file = await getUserFileById(req.user.id, fileId);
    if (!file) {
      return res.status(404).json({ message: "File not found." });
    }

    if (!file.password_hash) {
      return res.json({ granted: true, passwordRequired: false });
    }

    const supplied = typeof req.body?.password === "string" ? req.body.password : "";
    if (!supplied) {
      return res.status(400).json({ message: "Password is required." });
    }

    const isValid = await bcrypt.compare(supplied, file.password_hash);
    if (!isValid) {
      return res.status(403).json({ message: "Invalid file password." });
    }

    return res.json({ granted: true, passwordRequired: true });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  uploadFile,
  listFiles,
  generatePreviewLink,
  serveSignedPreview,
  verifyFileAccess,
  downloadFile,
  previewFile,
  deleteFile,
  previewTextFile,
};
