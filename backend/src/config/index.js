// Node modules
require("dotenv").config();

// Settings the server cannot start without
const requiredSettings = [
  // Server
  "PORT",
  "CLIENT_URL",
  // Database
  "DB_URL",
  // AWS (credentials come from AWS_PROFILE locally, from the EC2 role in production)
  "AWS_REGION",
  "S3_BUCKET",
  // Authentication
  "SALT",
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",
  "GOOGLE_CLIENT_REDIRECT_URL",
  "SESSION_SECRET",
  "JWT_KEY",
  "ACCESS_TOKEN_SECRET",
  "REFRESH_TOKEN_SECRET",
  "PASSWORD_REFRESH_TOKEN_SECRET",
];

const missingSettings = requiredSettings.filter(
  (name) => !process.env[name]?.trim(),
);

if (missingSettings.length > 0) {
  throw new Error(`Missing required settings: ${missingSettings.join(", ")}`);
}

function readIntegerSetting(name, min, max) {
  const value = Number(process.env[name]);

  if (!Number.isSafeInteger(value) || value < min || value > max) {
    throw new Error(`${name} must be a whole number from ${min} to ${max}.`);
  }

  return value;
}

// CORS and the Origin checks compare against this value exactly,
// so it must be "scheme://host[:port]" with no path and no trailing slash.
function readOriginSetting(name) {
  const value = process.env[name].trim();
  let origin;

  try {
    origin = new URL(value).origin;
  } catch {
    throw new Error(`${name} must be a full URL such as https://example.com`);
  }

  if (origin !== value) {
    throw new Error(
      `${name} must contain only the scheme and host (no path, no trailing slash). Expected: ${origin}`,
    );
  }

  return value;
}

const googleAuthCreds = {
  CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
  CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
  REDIRECT_URL: process.env.GOOGLE_CLIENT_REDIRECT_URL,
  SCOPES: [
    "openid",
    "https://www.googleapis.com/auth/userinfo.email",
    "https://www.googleapis.com/auth/userinfo.profile",
  ],
};

function readTokenLifetimeMs(name) {
  const ms = Number(process.env[name]);

  if (!Number.isSafeInteger(ms) || ms < 1_000 || ms % 1_000 !== 0) {
    throw new Error(
      `${name} must be a positive whole number of seconds in milliseconds.`,
    );
  }

  return ms;
}

function readTokenLifetimeSeconds(name) {
  const seconds = Number(process.env[name]);

  if (!Number.isSafeInteger(seconds) || seconds <= 0) {
    throw new Error(`${name} must be a positive whole number of seconds.`);
  }

  return seconds;
}

const common = {
  AUTH_COOKIE_OPTIONS: {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
  },
  PORT: readIntegerSetting("PORT", 1, 65535),
  // Address the server listens on (not the database host)
  HOST: process.env.HOST?.trim() || "localhost",
  CLIENT_URL: readOriginSetting("CLIENT_URL"),
  // bcrypt cost factor
  SALT_ROUNDS: readIntegerSetting("SALT", 10, 14),
  SESSION_SECRET: process.env.SESSION_SECRET,
  ACCESS_TOKEN_SECRET: process.env.ACCESS_TOKEN_SECRET,
  REFRESH_TOKEN_SECRET: process.env.REFRESH_TOKEN_SECRET,
  PASSWORD_REFRESH_TOKEN_SECRET: process.env.PASSWORD_REFRESH_TOKEN_SECRET,
  PASSWORD_ACCESS_TOKEN_TTL_SECONDS: readTokenLifetimeSeconds(
    "PASSWORD_ACCESS_TOKEN_TTL_SECONDS",
  ),
  PASSWORD_REFRESH_SESSION_TTL_SECONDS: readTokenLifetimeSeconds(
    "PASSWORD_REFRESH_SESSION_TTL_SECONDS",
  ),
  ACCESS_TOKEN_MAX_AGE: readTokenLifetimeMs("ACCESS_TOKEN_MAX_AGE"),
  REFRESH_TOKEN_MAX_AGE: readTokenLifetimeMs("REFRESH_TOKEN_MAX_AGE"),
};

const dbCreds = {
  DB_URL: process.env.DB_URL,
};

const awsConfig = {
  REGION: process.env.AWS_REGION,
  S3_BUCKET: process.env.S3_BUCKET,
};

module.exports = { googleAuthCreds, common, dbCreds, awsConfig };
