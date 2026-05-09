const dotenv = require("dotenv");

dotenv.config();

const isProduction = process.env.NODE_ENV === "production";

const defaults = {
  DATABASE_URL: "postgresql://postgres:password@localhost:5432/file_preview_app",
  JWT_SECRET: "dev_jwt_secret_change_me",
  FILE_ENCRYPTION_MASTER_KEY:
    "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef",
};

function getEnvVar(name) {
  const value = process.env[name];
  if (value) {
    return value;
  }

  if (isProduction) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return defaults[name];
}

module.exports = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || "development",
  clientUrl: process.env.CLIENT_URL || "http://localhost:5173",
  publicBaseUrl: process.env.PUBLIC_BASE_URL || "",
  databaseUrl: getEnvVar("DATABASE_URL"),
  jwtSecret: getEnvVar("JWT_SECRET"),
  fileEncryptionMasterKey: getEnvVar("FILE_ENCRYPTION_MASTER_KEY"),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "1d",
  maxFileSizeBytes: Number(process.env.MAX_FILE_SIZE_MB || 20) * 1024 * 1024,
};
