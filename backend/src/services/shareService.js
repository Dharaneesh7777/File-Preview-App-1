const db = require("../config/db");

async function createShareLink({ fileId, token, isPublic, passwordHash, expiresAt }) {
  const query = `
    INSERT INTO share_links (file_id, token, is_public, password_hash, expires_at)
    VALUES ($1, $2, $3, $4, $5)
    RETURNING id, file_id, token, is_public, expires_at, created_at,
      (password_hash IS NOT NULL) AS is_password_protected
  `;

  const { rows } = await db.query(query, [fileId, token, isPublic, passwordHash, expiresAt]);
  return rows[0];
}

async function getShareLinkByToken(token) {
  const query = `
    SELECT
      s.id,
      s.file_id,
      s.token,
      s.is_public,
      s.password_hash,
      s.expires_at,
      s.created_at,
      f.user_id,
      f.filename,
      f.filepath AS file_path,
      f.filetype AS file_type,
      f.mime_type,
      f.size,
      f.encryption_key,
      f.iv,
      f.is_encrypted
    FROM share_links s
    INNER JOIN files f ON f.id = s.file_id
    WHERE s.token = $1
    LIMIT 1
  `;

  const { rows } = await db.query(query, [token]);
  return rows[0] || null;
}

async function getShareLinksForFile(fileId, ownerId) {
  const query = `
    SELECT
      s.id,
      s.file_id,
      s.token,
      s.is_public,
      s.expires_at,
      s.created_at,
      (s.password_hash IS NOT NULL) AS is_password_protected
    FROM share_links s
    INNER JOIN files f ON f.id = s.file_id
    WHERE s.file_id = $1 AND f.user_id = $2
    ORDER BY s.created_at DESC
  `;

  const { rows } = await db.query(query, [fileId, ownerId]);
  return rows;
}

async function deleteShareLink(shareId, ownerId) {
  const query = `
    DELETE FROM share_links s
    USING files f
    WHERE s.id = $1 AND s.file_id = f.id AND f.user_id = $2
    RETURNING s.id
  `;

  const { rows } = await db.query(query, [shareId, ownerId]);
  return rows[0] || null;
}

module.exports = {
  createShareLink,
  getShareLinkByToken,
  getShareLinksForFile,
  deleteShareLink,
};
