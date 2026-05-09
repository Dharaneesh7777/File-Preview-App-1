CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  is_admin BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

ALTER TABLE users ADD COLUMN IF NOT EXISTS is_admin BOOLEAN NOT NULL DEFAULT FALSE;

CREATE TABLE IF NOT EXISTS files (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  filename TEXT NOT NULL,
  filepath TEXT NOT NULL,
  filetype VARCHAR(40) NOT NULL,
  encryption_key TEXT NOT NULL,
  iv VARCHAR(128) NOT NULL,
  is_encrypted BOOLEAN NOT NULL DEFAULT TRUE,
  password_hash TEXT,
  original_name TEXT NOT NULL,
  stored_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_type VARCHAR(40) NOT NULL,
  mime_type VARCHAR(120) NOT NULL,
  size BIGINT NOT NULL,
  upload_date TIMESTAMP NOT NULL DEFAULT NOW()
);

ALTER TABLE files ADD COLUMN IF NOT EXISTS filename TEXT;
ALTER TABLE files ADD COLUMN IF NOT EXISTS filepath TEXT;
ALTER TABLE files ADD COLUMN IF NOT EXISTS filetype VARCHAR(40);
ALTER TABLE files ADD COLUMN IF NOT EXISTS encryption_key TEXT;
ALTER TABLE files ADD COLUMN IF NOT EXISTS iv VARCHAR(128);
ALTER TABLE files ADD COLUMN IF NOT EXISTS is_encrypted BOOLEAN DEFAULT TRUE;
ALTER TABLE files ADD COLUMN IF NOT EXISTS password_hash TEXT;
ALTER TABLE files ADD COLUMN IF NOT EXISTS original_name TEXT;
ALTER TABLE files ADD COLUMN IF NOT EXISTS stored_name TEXT;
ALTER TABLE files ADD COLUMN IF NOT EXISTS file_path TEXT;
ALTER TABLE files ADD COLUMN IF NOT EXISTS file_type VARCHAR(40);
ALTER TABLE files ADD COLUMN IF NOT EXISTS mime_type VARCHAR(120);
ALTER TABLE files ADD COLUMN IF NOT EXISTS size BIGINT;
ALTER TABLE files ADD COLUMN IF NOT EXISTS upload_date TIMESTAMP DEFAULT NOW();

UPDATE files
SET
  filename = COALESCE(filename, original_name),
  filepath = COALESCE(filepath, file_path),
  filetype = COALESCE(filetype, file_type),
  original_name = COALESCE(original_name, filename),
  file_path = COALESCE(file_path, filepath),
  file_type = COALESCE(file_type, filetype),
  is_encrypted = CASE
    WHEN encryption_key IS NULL OR iv IS NULL THEN FALSE
    ELSE COALESCE(is_encrypted, TRUE)
  END,
  upload_date = COALESCE(upload_date, NOW())
WHERE
  filename IS NULL
  OR filepath IS NULL
  OR filetype IS NULL
  OR original_name IS NULL
  OR file_path IS NULL
  OR file_type IS NULL
  OR is_encrypted IS NULL
  OR upload_date IS NULL;

CREATE INDEX IF NOT EXISTS idx_files_user_id ON files(user_id);
CREATE INDEX IF NOT EXISTS idx_files_upload_date ON files(upload_date DESC);

CREATE TABLE IF NOT EXISTS share_links (
  id SERIAL PRIMARY KEY,
  file_id INTEGER NOT NULL REFERENCES files(id) ON DELETE CASCADE,
  token VARCHAR(120) NOT NULL UNIQUE,
  is_public BOOLEAN NOT NULL DEFAULT TRUE,
  password_hash TEXT,
  expires_at TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

ALTER TABLE share_links ADD COLUMN IF NOT EXISTS token VARCHAR(120);
ALTER TABLE share_links ADD COLUMN IF NOT EXISTS file_id INTEGER;
ALTER TABLE share_links ADD COLUMN IF NOT EXISTS is_public BOOLEAN DEFAULT TRUE;
ALTER TABLE share_links ADD COLUMN IF NOT EXISTS password_hash TEXT;
ALTER TABLE share_links ADD COLUMN IF NOT EXISTS expires_at TIMESTAMP;
ALTER TABLE share_links ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW();

CREATE UNIQUE INDEX IF NOT EXISTS idx_share_links_token ON share_links(token);
CREATE INDEX IF NOT EXISTS idx_share_links_file_id ON share_links(file_id);
CREATE INDEX IF NOT EXISTS idx_share_links_expires_at ON share_links(expires_at);
