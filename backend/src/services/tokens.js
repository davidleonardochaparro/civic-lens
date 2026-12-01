// Node modules
const jwt = require("jsonwebtoken");
const { randomUUID } = require("node:crypto");

// Custom modules
const { common } = require("../config/index.js");

function createAccessToken(
  payload,
  maxAgeMs = Number(common.ACCESS_TOKEN_MAX_AGE),
) {
  return jwt.sign(payload, common.ACCESS_TOKEN_SECRET, {
    expiresIn: Math.floor(maxAgeMs / 1_000),
  });
}

const createTokens = (payload) => {
  const access_token = createAccessToken(payload);
  const refresh_token = jwt.sign(payload, common.REFRESH_TOKEN_SECRET, {
    jwtid: randomUUID(),
    expiresIn: Number(common.REFRESH_TOKEN_MAX_AGE) / 1_000,
  });

  return { access_token, refresh_token };
};

const verifyToken = (token) => {
  return jwt.verify(token, common.ACCESS_TOKEN_SECRET);
};

function verifyRefreshToken(token) {
  const claims = jwt.verify(token, common.REFRESH_TOKEN_SECRET, {
    algorithms: ["HS256"],
  });

  if (
    typeof claims === "string" ||
    typeof claims.exp !== "number" ||
    typeof claims.userId !== "number" ||
    !Number.isSafeInteger(claims.userId) ||
    claims.userId < 1
  ) {
    throw new Error("Invalid refresh token.");
  }

  return { userId: claims.userId };
}

module.exports = {
  createAccessToken,
  createTokens,
  verifyToken,
  verifyRefreshToken,
};
