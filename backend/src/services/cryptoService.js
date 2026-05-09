const crypto = require("crypto");
const fs = require("fs");
const fsp = require("fs/promises");
const path = require("path");
const env = require("../config/env");

const FILE_ENCRYPTION_ALGORITHM = "aes-256-cbc";
const KEY_WRAP_ALGORITHM = "aes-256-gcm";

function getMasterKeyBuffer() {
  const key = Buffer.from(env.fileEncryptionMasterKey, "hex");
  if (key.length !== 32) {
    throw new Error("FILE_ENCRYPTION_MASTER_KEY must be a 64-character hex string.");
  }
  return key;
}

function wrapFileKey(fileKey) {
  const wrapIv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(KEY_WRAP_ALGORITHM, getMasterKeyBuffer(), wrapIv);
  const encrypted = Buffer.concat([cipher.update(fileKey), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${wrapIv.toString("base64")}.${authTag.toString("base64")}.${encrypted.toString("base64")}`;
}

function unwrapFileKey(wrappedKey) {
  const parts = String(wrappedKey || "").split(".");
  if (parts.length !== 3) {
    throw new Error("Invalid wrapped encryption key format.");
  }

  const [ivB64, tagB64, dataB64] = parts;
  const wrapIv = Buffer.from(ivB64, "base64");
  const authTag = Buffer.from(tagB64, "base64");
  const encrypted = Buffer.from(dataB64, "base64");

  const decipher = crypto.createDecipheriv(KEY_WRAP_ALGORITHM, getMasterKeyBuffer(), wrapIv);
  decipher.setAuthTag(authTag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]);
}

function ensureDirectory(filePath) {
  const targetDir = path.dirname(filePath);
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }
}

async function encryptBufferToFile(buffer, outputPath) {
  ensureDirectory(outputPath);

  const fileKey = crypto.randomBytes(32);
  const fileIv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(FILE_ENCRYPTION_ALGORITHM, fileKey, fileIv);
  const encrypted = Buffer.concat([cipher.update(buffer), cipher.final()]);

  await fsp.writeFile(outputPath, encrypted);

  return {
    wrappedFileKey: wrapFileKey(fileKey),
    ivHex: fileIv.toString("hex"),
  };
}

async function decryptFileToBuffer({ filePath, wrappedFileKey, ivHex }) {
  const encrypted = await fsp.readFile(filePath);
  const fileKey = unwrapFileKey(wrappedFileKey);
  const iv = Buffer.from(ivHex, "hex");
  const decipher = crypto.createDecipheriv(FILE_ENCRYPTION_ALGORITHM, fileKey, iv);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]);
}

module.exports = {
  encryptBufferToFile,
  decryptFileToBuffer,
};
