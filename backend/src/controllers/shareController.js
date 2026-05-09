const crypto = require("crypto");
const fs = require("fs");
const bcrypt = require("bcryptjs");
const {
  createShareLink,
  getShareLinkByToken,
  getShareLinksForFile,
  deleteShareLink,
} = require("../services/shareService");
const { getUserFileById } = require("../services/fileService");
const { decryptFileToBuffer } = require("../services/cryptoService");

function parseShareId(value) {
  const shareId = Number(value);
  if (!Number.isInteger(shareId) || shareId < 1) {
    return null;
  }
  return shareId;
}

function getSharePassword(req) {
  const fromHeader = req.headers["x-share-password"];
  const fromBody = req.body?.password;
  const value = typeof fromHeader === "string" ? fromHeader : fromBody;
  return typeof value === "string" ? value : "";
}

function isExpired(expiresAt) {
  return expiresAt && new Date(expiresAt).getTime() < Date.now();
}

async function loadSharedFileBuffer(file) {
  if (!file.is_encrypted || !file.encryption_key || !file.iv) {
    return fs.readFileSync(file.file_path);
  }

  return decryptFileToBuffer({
    filePath: file.file_path,
    wrappedFileKey: file.encryption_key,
    ivHex: file.iv,
  });
}

async function resolveShareAccess(req, res, share) {
  if (isExpired(share.expires_at)) {
    res.status(410).json({ message: "Link expired." });
    return false;
  }

  const suppliedPassword = getSharePassword(req);
  const hasPassword = Boolean(share.password_hash);
  const hasValidPassword = hasPassword && suppliedPassword
    ? await bcrypt.compare(suppliedPassword, share.password_hash)
    : false;

  if (hasPassword && suppliedPassword && !hasValidPassword) {
    res.status(403).json({ message: "Invalid share password." });
    return false;
  }

  if (share.is_public) {
    if (hasPassword && !hasValidPassword) {
      res.status(401).json({ message: "Share password required.", requiresPassword: true });
      return false;
    }
    return true;
  }

  if (req.user) {
    return true;
  }

  if (hasValidPassword) {
    return true;
  }

  res.status(401).json({
    message: "Private link. Login or provide valid password.",
    requiresLogin: true,
    requiresPassword: hasPassword,
  });
  return false;
}

async function generateShareLink(req, res, next) {
  try {
    const { fileId, isPublic = true, expiresAt = null, password = "" } = req.body;
    const normalizedFileId = Number(fileId);

    if (!Number.isInteger(normalizedFileId) || normalizedFileId < 1) {
      return res.status(400).json({ message: "Valid fileId is required." });
    }

    const file = await getUserFileById(req.user.id, normalizedFileId);
    if (!file) {
      return res.status(404).json({ message: "File not found." });
    }

    let expiryDate = null;
    if (expiresAt) {
      const parsed = new Date(expiresAt);
      if (Number.isNaN(parsed.getTime()) || parsed.getTime() <= Date.now()) {
        return res.status(400).json({ message: "expiresAt must be a future datetime." });
      }
      expiryDate = parsed.toISOString();
    }

    const cleanPassword = String(password || "").trim();
    if (cleanPassword && cleanPassword.length < 6) {
      return res.status(400).json({ message: "Share password must be at least 6 characters." });
    }

    const passwordHash = cleanPassword ? await bcrypt.hash(cleanPassword, 10) : null;
    const token = crypto.randomBytes(24).toString("hex");

    const share = await createShareLink({
      fileId: normalizedFileId,
      token,
      isPublic: Boolean(isPublic),
      passwordHash,
      expiresAt: expiryDate,
    });

    return res.status(201).json(share);
  } catch (error) {
    return next(error);
  }
}

async function listFileShareLinks(req, res, next) {
  try {
    const fileId = Number(req.params.fileId);
    if (!Number.isInteger(fileId) || fileId < 1) {
      return res.status(400).json({ message: "Invalid file id." });
    }

    const file = await getUserFileById(req.user.id, fileId);
    if (!file) {
      return res.status(404).json({ message: "File not found." });
    }

    const links = await getShareLinksForFile(fileId, req.user.id);
    return res.json(links);
  } catch (error) {
    return next(error);
  }
}

async function removeShareLink(req, res, next) {
  try {
    const shareId = parseShareId(req.params.id);
    if (!shareId) {
      return res.status(400).json({ message: "Invalid share id." });
    }

    const deleted = await deleteShareLink(shareId, req.user.id);
    if (!deleted) {
      return res.status(404).json({ message: "Share link not found." });
    }

    return res.json({ message: "Share link deleted." });
  } catch (error) {
    return next(error);
  }
}

async function getShareInfo(req, res, next) {
  try {
    const share = await getShareLinkByToken(req.params.token);
    if (!share) {
      return res.status(404).json({ message: "Share link not found." });
    }

    if (isExpired(share.expires_at)) {
      return res.status(410).json({ message: "Link expired." });
    }

    return res.json({
      token: share.token,
      file_id: share.file_id,
      filename: share.filename,
      filetype: share.file_type,
      mime_type: share.mime_type,
      size: share.size,
      is_public: share.is_public,
      expires_at: share.expires_at,
      requires_password: Boolean(share.password_hash),
    });
  } catch (error) {
    return next(error);
  }
}

async function verifySharePassword(req, res, next) {
  try {
    const share = await getShareLinkByToken(req.params.token);
    if (!share) {
      return res.status(404).json({ message: "Share link not found." });
    }

    if (isExpired(share.expires_at)) {
      return res.status(410).json({ message: "Link expired." });
    }

    if (!share.password_hash) {
      return res.json({ granted: true, requiresPassword: false });
    }

    const supplied = String(req.body?.password || "");
    if (!supplied) {
      return res.status(400).json({ message: "Password is required." });
    }

    const isValid = await bcrypt.compare(supplied, share.password_hash);
    if (!isValid) {
      return res.status(403).json({ message: "Invalid share password." });
    }

    return res.json({ granted: true, requiresPassword: true });
  } catch (error) {
    return next(error);
  }
}

async function previewSharedFile(req, res, next) {
  try {
    const share = await getShareLinkByToken(req.params.token);
    if (!share) {
      return res.status(404).json({ message: "Share link not found." });
    }

    if (!(await resolveShareAccess(req, res, share))) {
      return undefined;
    }

    const buffer = await loadSharedFileBuffer(share);
    res.setHeader("Content-Type", share.mime_type);
    return res.send(buffer);
  } catch (error) {
    return next(error);
  }
}

async function downloadSharedFile(req, res, next) {
  try {
    const share = await getShareLinkByToken(req.params.token);
    if (!share) {
      return res.status(404).json({ message: "Share link not found." });
    }

    if (!(await resolveShareAccess(req, res, share))) {
      return undefined;
    }

    const buffer = await loadSharedFileBuffer(share);
    res.setHeader("Content-Type", share.mime_type);
    res.setHeader("Content-Disposition", `attachment; filename=\"${share.filename}\"`);
    return res.send(buffer);
  } catch (error) {
    return next(error);
  }
}

async function previewSharedText(req, res, next) {
  try {
    const share = await getShareLinkByToken(req.params.token);
    if (!share) {
      return res.status(404).json({ message: "Share link not found." });
    }

    if (share.file_type !== "text") {
      return res.status(400).json({ message: "This shared file is not text." });
    }

    if (!(await resolveShareAccess(req, res, share))) {
      return undefined;
    }

    const buffer = await loadSharedFileBuffer(share);
    return res.json({ content: buffer.toString("utf8") });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  generateShareLink,
  listFileShareLinks,
  removeShareLink,
  getShareInfo,
  verifySharePassword,
  previewSharedFile,
  downloadSharedFile,
  previewSharedText,
};

