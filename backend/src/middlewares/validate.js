// Node modules
const jwt = require("jsonwebtoken");

// Custom modules
const { common } = require("../config/index.js");
const { User } = require("../schemas/user.model");
const { verifyToken } = require("../services/tokens");

const signInRequired = { message: "Sign-in required." };

const validateSession = async (req, res, next) => {
  if (req.method === "OPTIONS") {
    return next();
  }

  const authorization = req.get("authorization");
  let userId;

  if (authorization !== undefined) {
    // Existing password clients send either a raw token or "Bearer <token>".
    const token = authorization.replace(/^Bearer\s+/i, "");

    try {
      const claims = jwt.verify(token, process.env.JWT_KEY, {
        algorithms: ["HS256"],
      });
      userId = claims.id;
    } catch {
      return res.status(401).json(signInRequired);
    }
  } else {
    const token = req.cookies?.access_token;
    if (!token) {
      return res.status(401).json(signInRequired);
    }

    const isRead = req.method === "GET" || req.method === "HEAD";
    if (!isRead && req.get("Origin") !== common.CLIENT_URL) {
      return res.sendStatus(403);
    }

    try {
      userId = verifyToken(token).userId;
    } catch {
      return res.status(401).json(signInRequired);
    }
  }

  if (!Number.isSafeInteger(userId) || userId < 1) {
    return res.status(401).json(signInRequired);
  }

  try {
    const user = await User.findByPk(userId, {
      attributes: ["id", "role"],
    });
    if (!user) {
      return res.status(401).json(signInRequired);
    }

    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
};

module.exports = validateSession;
