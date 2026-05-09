const db = require("../config/db");

async function createFileRecord({
  userId,
  filename,
  storedName,
  filePath,
  fileType,
  mimeType,
  size,
  encryptionKey,
  iv,
  isEncrypted,
  passwordHash,
}) {
  const query = `
    INSERT INTO files (
      user_id,
      filename,
      filepath,
      filetype,
      encryption_key,
      iv,
      is_encrypted,
      password_hash,
      mime_type,
      size,
      original_name,
      stored_name,
      file_path,
      file_type
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
    RETURNING
      id,
      user_id,
      filename,
      stored_name,
      filepath AS filepath,
      filetype,
      mime_type,
      size,
      upload_date,
      is_encrypted,
      (password_hash IS NOT NULL) AS is_password_protected
  `;

  const values = [
    userId,
    filename,
    filePath,
    fileType,
    encryptionKey,
    iv,
    isEncrypted,
    passwordHash,
    mimeType,
    size,
    filename,
    storedName,
    filePath,
    fileType,
  ];

  const { rows } = await db.query(query, values);
  return rows[0];
}

async function getUserFiles(userId, searchTerm) {
  let query = `
    SELECT
      id,
      user_id,
      filename AS original_name,
      stored_name,
      filepath AS file_path,
      filetype AS file_type,
      mime_type,
      size,
      upload_date,
      is_encrypted,
      (password_hash IS NOT NULL) AS is_password_protected
    FROM files
    WHERE user_id = $1
  `;
  const values = [userId];

  if (searchTerm) {
    values.push(`%${searchTerm}%`);
    query += ` AND filename ILIKE $${values.length}`;
  }

  query += " ORDER BY upload_date DESC";

  const { rows } = await db.query(query, values);
  return rows;
}

async function getUserFileById(userId, fileId) {
  const query = `
    SELECT
      id,
      user_id,
      filename AS original_name,
      filepath AS file_path,
      filetype AS file_type,
      mime_type,
      size,
      upload_date,
      encryption_key,
      iv,
      is_encrypted,
      password_hash,
      stored_name
    FROM files
    WHERE id = $1 AND user_id = $2
    LIMIT 1
  `;
  const { rows } = await db.query(query, [fileId, userId]);
  return rows[0] || null;
}

async function deleteUserFileById(userId, fileId) {
  const query = `
    DELETE FROM files
    WHERE id = $1 AND user_id = $2
    RETURNING id, filepath
  `;
  const { rows } = await db.query(query, [fileId, userId]);
  return rows[0] || null;
}

module.exports = {
  createFileRecord,
  getUserFiles,
  getUserFileById,
  deleteUserFileById,
};
