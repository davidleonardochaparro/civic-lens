// Node modules
const { createHash, randomUUID } = require("node:crypto");
const jwt = require("jsonwebtoken");

// Custom modules
const { common } = require("../config");
const { PasswordSession } = require("../schemas/passwordSession.model");
const { db } = require("../db");

function hashRefreshToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

function createPasswordRefreshToken(userId, sessionId, expiresAt) {
  return jwt.sign(
    {
      id: userId,
      sid: sessionId,
      purpose: "refresh",
      exp: Math.floor(expiresAt.getTime() / 1000),
    },
    common.PASSWORD_REFRESH_TOKEN_SECRET,
    { algorithm: "HS256", jwtid: randomUUID() },
  );
}

function verifyPasswordRefreshToken(refreshToken) {
  const claims = jwt.verify(
    refreshToken,
    common.PASSWORD_REFRESH_TOKEN_SECRET,
    {
      algorithms: ["HS256"],
    },
  );

  if (
    claims.purpose !== "refresh" ||
    !Number.isSafeInteger(claims.id) ||
    claims.id < 1 ||
    typeof claims.sid !== "string" ||
    claims.sid.length === 0 ||
    !Number.isSafeInteger(claims.exp)
  ) {
    throw new Error("Invalid password refresh token.");
  }

  return claims;
}

async function findSessionForRefresh(claims, refreshToken, transaction) {
  return PasswordSession.findOne({
    where: {
      id: claims.sid,
      user_id: claims.id,
      refresh_token_hash: hashRefreshToken(refreshToken),
    },
    transaction,
    lock: transaction.LOCK.UPDATE,
  });
}

function createPasswordAccessToken(userId, sessionId, sessionExpiresAt) {
  const nowSeconds = Math.floor(Date.now() / 1000);
  const sessionEndSeconds = Math.floor(sessionExpiresAt.getTime() / 1000);
  const accessEndSeconds =
    nowSeconds + common.PASSWORD_ACCESS_TOKEN_TTL_SECONDS;
  const exp = Math.min(accessEndSeconds, sessionEndSeconds);

  return jwt.sign({ id: userId, sid: sessionId, exp }, process.env.JWT_KEY, {
    algorithm: "HS256",
  });
}

async function createPasswordSession(userId, transaction) {
  const sessionId = randomUUID();
  const expiresAt = new Date(
    Date.now() + common.PASSWORD_REFRESH_SESSION_TTL_SECONDS * 1000,
  );

  const token = createPasswordAccessToken(userId, sessionId, expiresAt);
  const refreshToken = createPasswordRefreshToken(userId, sessionId, expiresAt);

  await PasswordSession.create(
    {
      id: sessionId,
      user_id: userId,
      refresh_token_hash: hashRefreshToken(refreshToken),
      expires_at: expiresAt,
    },
    { transaction },
  );

  return { token, refreshToken };
}

async function renewPasswordSession(refreshToken) {
  let claims;
  try {
    claims = verifyPasswordRefreshToken(refreshToken);
  } catch {
    return null;
  }

  return db.transaction(async (transaction) => {
    const session = await findSessionForRefresh(
      claims,
      refreshToken,
      transaction,
    );
    if (!session || session.expires_at.getTime() <= Date.now()) {
      return null;
    }

    const token = createPasswordAccessToken(
      session.user_id,
      session.id,
      session.expires_at,
    );
    const nextRefreshToken = createPasswordRefreshToken(
      session.user_id,
      session.id,
      session.expires_at,
    );

    await session.update(
      { refresh_token_hash: hashRefreshToken(nextRefreshToken) },
      { transaction },
    );

    return { token, refreshToken: nextRefreshToken };
  });
}

async function revokePasswordSession(refreshToken) {
  let claims;
  try {
    claims = verifyPasswordRefreshToken(refreshToken);
  } catch {
    return;
  }

  await PasswordSession.destroy({
    where: {
      id: claims.sid,
      user_id: claims.id,
    },
  });
}

module.exports = {
  createPasswordSession,
  renewPasswordSession,
  revokePasswordSession,
};
