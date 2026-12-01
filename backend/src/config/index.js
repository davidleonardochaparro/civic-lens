// Node modules
require("dotenv").config();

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

const common = {
  AUTH_COOKIE_OPTIONS: {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
  },
  PORT: process.env.PORT,
  CLIENT_URL: process.env.CLIENT_URL ?? "http://localhost:5173",
  SESSION_SECRET: process.env.JWT_KEY,
  ACCESS_TOKEN_SECRET: process.env.ACCESS_TOKEN_SECRET,
  REFRESH_TOKEN_SECRET: process.env.REFRESH_TOKEN_SECRET,
  ACCESS_TOKEN_MAX_AGE: process.env.ACCESS_TOKEN_MAX_AGE,
  REFRESH_TOKEN_MAX_AGE: process.env.REFRESH_TOKEN_MAX_AGE,
};

const dbCreds = {
  DB_URL: process.env.DB_URL,
};

module.exports = { googleAuthCreds, common, dbCreds };
