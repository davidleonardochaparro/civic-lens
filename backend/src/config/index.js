// Node modules
require("dotenv").config();

const requiredAuthSettings = [
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",
  "GOOGLE_CLIENT_REDIRECT_URL",
  "SESSION_SECRET",
  "JWT_KEY",
  "ACCESS_TOKEN_SECRET",
  "REFRESH_TOKEN_SECRET",
  "PASSWORD_REFRESH_TOKEN_SECRET",
];

for (const name of requiredAuthSettings) {
  if (!process.env[name]?.trim()) {
    throw new Error(`Missing required authentication setting: ${name}`);
  }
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
  PORT: process.env.PORT,
  CLIENT_URL: process.env.CLIENT_URL ?? "http://localhost:5173",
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

module.exports = { googleAuthCreds, common, dbCreds };
