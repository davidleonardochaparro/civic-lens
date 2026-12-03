// Node modules
const crypto = require("crypto");
const { Auth } = require("googleapis");
const { UniqueConstraintError } = require("sequelize");
const { col, fn, where } = require("sequelize");

// Custom modules
const { googleAuthCreds } = require("../config/index.js");
const { createOAuth2Client } = require("../libs/oauth2Client.js");
const { common } = require("../config/index.js");

// Services
const { createTokens } = require("../services/tokens.js");
const { verifyToken } = require("../services/tokens.js");
const { createAccessToken } = require("../services/tokens.js");
const { verifyRefreshToken } = require("../services/tokens.js");

// Models
const { User } = require("../schemas/user.model.js");

const googleAuth = async (req, res) => {
  const state = crypto.randomBytes(32).toString("hex");
  req.session.state = state;

  const oauth2Client = createOAuth2Client();

  const { codeVerifier, codeChallenge } =
    await oauth2Client.generateCodeVerifierAsync();
  if (!codeChallenge) return res.sendStatus(500);
  req.session.codeVerifier = codeVerifier;

  const authorizationUrl = oauth2Client.generateAuthUrl({
    scope: googleAuthCreds.SCOPES,
    state,
    code_challenge: codeChallenge,
    code_challenge_method: Auth.CodeChallengeMethod.S256,
  });

  await new Promise((resolve, reject) => {
    req.session.save((err) => {
      if (err) return reject(err);
      resolve();
    });
  });

  res.redirect(authorizationUrl);
};

const googleAuthCallback = async (req, res) => {
  const query = req.query;

  // Handle case when state isn't match
  if (!req.session.state || query.state !== req.session.state) {
    return res
      .status(400)
      .send({ message: "State mismatch. Possible CSRF attack" });
  }

  const codeVerifier = req.session.codeVerifier;
  delete req.session.state;
  delete req.session.codeVerifier;

  await new Promise((resolve, reject) => {
    req.session.save((err) => {
      if (err) return reject(err);
      resolve();
    });
  });

  if ("error" in query) {
    if (query.error === "access_denied") {
      return res.redirect(
        303,
        `${common.CLIENT_URL}/auth/login?notice=google-canceled`,
      );
    }

    return res.sendStatus(400);
  }

  const code = query.code;
  if (typeof code !== "string" || !code || !codeVerifier) {
    return res.status(400).send("Please start Google sign-in again.");
  }

  // Exchange the authorization code and fetch teh user's profile
  // Any failure here (network error, invalid/expired code, revoked consent)
  // must be reported to the client instead of crashing the handler.
  let claims;

  try {
    const oauth2Client = createOAuth2Client();
    const { tokens } = await oauth2Client.getToken({ code, codeVerifier });
    if (!tokens.id_token) return res.sendStatus(401);

    const ticket = await oauth2Client.verifyIdToken({
      idToken: tokens.id_token,
      audience: googleAuthCreds.CLIENT_ID,
    });
    claims = ticket.getPayload();
  } catch (err) {
    console.error(
      "Google sign-in failed",
      err instanceof Error ? err.name : "Unknown error",
    );
    return res.sendStatus(502);
  }

  if (!claims?.sub) return res.sendStatus(401);

  const email = claims.email?.trim();
  if (!email || claims.email_verified !== true) {
    return res
      .status(403)
      .send("Google sign-in requires a verified email address.");
  }

  const google_sub = claims.sub;
  const first_name = claims.given_name?.trim();
  const last_name = claims.family_name?.trim();
  const photo = claims.picture?.trim();

  const profile = {
    email,
    ...(first_name ? { first_name } : {}),
    ...(last_name ? { last_name } : {}),
    ...(photo ? { photo } : {}),
  };

  let user;
  let created;

  try {
    const namePart =
      [first_name, last_name]
        .filter(Boolean)
        .join(".")
        .normalize("NFKD")
        .toLowerCase()
        .replace(/[^a-z0-9.]/g, "")
        .slice(0, 11)
        .replace(/^\.+|\.+$/g, "") || "resident";

    for (let attempt = 0; attempt < 3; attempt++) {
      const suffix = crypto.randomBytes(5).toString("hex");
      const candidate = `${namePart}.${suffix}`;

      try {
        [user, created] = await User.findOrCreate({
          where: { google_sub },
          defaults: {
            ...profile,
            user_name: candidate,
          },
        });
        break;
      } catch (err) {
        if (!(err instanceof UniqueConstraintError)) throw err;

        const nameTaken = await User.findOne({
          attributes: ["id"],
          where: where(fn("LOWER", col("user_name")), candidate),
        });

        if (!nameTaken) throw err;

        if (attempt === 2) {
          return res.status(503).send("Please try Google sign-in again");
        }
      }
    }

    if (!created) {
      await user.update(profile);
    }
  } catch (err) {
    if (err instanceof UniqueConstraintError) {
      const emailOwner = await User.findOne({
        where: { email },
        attributes: ["google_sub"],
      });

      if (emailOwner && emailOwner.google_sub !== google_sub) {
        return res.redirect(
          303,
          `${common.CLIENT_URL}/auth/login?notice=use-existing-sign-in`,
        );
      }
    }

    console.error(
      "Failed to save Google user",
      err instanceof Error ? err.name : "Unknown error",
    );
    return res.sendStatus(500);
  }

  const userId = user.id;

  // Guard against issuing tokens without a resolved user id.
  if (!userId) {
    console.error("Unable to resolve user id for token creation");
    return res.sendStatus(500);
  }

  await new Promise((resolve, reject) => {
    req.session.regenerate((err) => {
      if (err) reject(err);
      else resolve();
    });
  });

  const tokens = createTokens({ userId });
  const refreshLifetimeMs = Number(common.REFRESH_TOKEN_MAX_AGE);

  req.session.renewal = {
    userId,
    refreshTokenHash: crypto
      .createHash("sha256")
      .update(tokens.refresh_token)
      .digest("hex"),
    expiresAt: Date.now() + refreshLifetimeMs,
  };

  req.session.cookie.maxAge = refreshLifetimeMs;

  await new Promise((resolve, reject) => {
    req.session.save((err) => {
      if (err) reject(err);
      else resolve();
    });
  });

  res.cookie("access_token", tokens.access_token, {
    ...common.AUTH_COOKIE_OPTIONS,
    maxAge: Number(common.ACCESS_TOKEN_MAX_AGE),
  });

  res.cookie("refresh_token", tokens.refresh_token, {
    ...common.AUTH_COOKIE_OPTIONS,
    maxAge: refreshLifetimeMs,
  });

  res.redirect(`${common.CLIENT_URL}/home`);
};

const getUser = async (req, res, next) => {
  res.set("Cache-Control", "no-store");

  const accessToken = req.cookies?.access_token;
  if (!accessToken) {
    return res.status(401).json({ message: "Sign-in required." });
  }

  let userId;
  try {
    const claims = verifyToken(accessToken);
    userId = claims.userId;
  } catch {
    return res.status(401).json({ message: "Sign-in required" });
  }

  if (!Number.isSafeInteger(userId) || userId < 1) {
    return res.status(401).json({ message: "Sign-in required." });
  }

  try {
    const me = await User.findByPk(userId, {
      attributes: [
        "id",
        "user_name",
        "first_name",
        "last_name",
        "photo",
        "email",
      ],
    });

    if (!me) {
      return res.status(401).json({ message: "Sign-in required" });
    }

    return res.json(me);
  } catch (err) {
    return next(err);
  }
};

const refreshSession = (req, res) => {
  res.set("Cache-Control", "no-store");

  if (req.get("origin") !== common.CLIENT_URL) {
    return res.sendStatus(403);
  }

  const token = req.cookies.refresh_token;
  const renewal = req.session.renewal;
  if (typeof token !== "string" || !renewal) {
    return res.sendStatus(401);
  }

  const maxAge = Math.min(
    Number(common.ACCESS_TOKEN_MAX_AGE),
    renewal.expiresAt - Date.now(),
  );

  if (!Number.isFinite(maxAge) || maxAge < 1_000) {
    return res.sendStatus(401);
  }

  const actualHash = crypto.createHash("sha256").update(token).digest();
  const savedHash = Buffer.from(renewal.refreshTokenHash, "hex");
  if (
    actualHash.length !== savedHash.length ||
    !crypto.timingSafeEqual(actualHash, savedHash)
  ) {
    return res.sendStatus(401);
  }

  try {
    if (verifyRefreshToken(token).userId !== renewal.userId) {
      return res.sendStatus(401);
    }
  } catch {
    return res.sendStatus(401);
  }

  const accessToken = createAccessToken({ userId: renewal.userId }, maxAge);
  res.cookie("access_token", accessToken, {
    ...common.AUTH_COOKIE_OPTIONS,
    maxAge,
  });

  return res.status(204).end();
};

const logout = (req, res) => {
  if (req.get("origin") !== common.CLIENT_URL) {
    res.sendStatus(403);
    return;
  }

  req.session.destroy((err) => {
    if (err) {
      console.error("Could not destroy session", err);
      res.status(500).send("Could not log out. Please try again.");
      return;
    }

    const options = common.AUTH_COOKIE_OPTIONS;
    res.clearCookie("access_token", options);
    res.clearCookie("refresh_token", options);
    res.clearCookie("connect.sid", options);

    res.status(204).end();
  });
};

module.exports = {
  googleAuth,
  googleAuthCallback,
  getUser,
  refreshSession,
  logout,
};
