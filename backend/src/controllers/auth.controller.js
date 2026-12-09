// Node modules
const { UniqueConstraintError } = require("sequelize");
const { randomBytes } = require("node:crypto");
const bcrypt = require("bcrypt");

// Custom modules
const { User } = require("../schemas/user.model");
const { common } = require("../config/index.js");
const SALT = common.SALT_ROUNDS;
const {
  createPasswordSession,
  renewPasswordSession,
  revokePasswordSession,
} = require("../services/passwordSession");
const { db } = require("../db");
const { PasswordSession } = require("../schemas/passwordSession.model");

async function createUserWithSession(userFields) {
  return db.transaction(async (transaction) => {
    const user = await User.create(userFields, { transaction });
    const pair = await createPasswordSession(user.id, transaction);

    return { user, pair };
  });
}

const registerUser = async (req, res) => {
  let { userName, email, password } = req.userNorm;

  const foundEmail = await User.findOne({ where: { email } });

  if (foundEmail) {
    return res.status(409).json({
      message: "email already registered",
    });
  }

  const passwordHash = await bcrypt.hash(password, SALT);
  let registration;

  for (let attempt = 0; attempt < 3; attempt++) {
    const candidate =
      attempt === 0
        ? userName
        : `${userName.slice(0, 11)}.${randomBytes(5).toString("hex")}`;

    try {
      registration = await createUserWithSession({
        user_name: candidate,
        email,
        password: passwordHash,
      });
      break;
    } catch (err) {
      if (!(err instanceof UniqueConstraintError)) throw err;

      const constraint = err.parent?.constraint;
      if (constraint === "users_email_key") {
        return res.status(409).json({ message: "email already registered" });
      }
      if (constraint !== "users_user_name_lower_unique") throw err;
    }
  }

  if (!registration) {
    return res.status(409).json({
      message: "Could not assign a username. Please try registering again.",
    });
  }

  const { user, pair } = registration;

  res.set("Cache-Control", "no-store");
  res.status(200).json({
    message: "User registered",
    user: {
      id: user.id,
      user_name: user.user_name,
      email: user.email,
    },
    token: pair.token,
    refreshToken: pair.refreshToken,
  });
};

const logUser = async (req, res) => {
  const { userName, password } = req.userNorm;
  const foundUser = await User.findOne({ where: { user_name: userName } });

  if (!foundUser?.password) {
    return res.status(403).json({ message: "Invalid username or password" });
  }

  const { dataValues: userData } = foundUser;

  let verifyPwd = await bcrypt.compare(password, userData.password);

  if (!verifyPwd) {
    return res.status(403).json({ message: "Invalid username or password." });
  }

  const pair = await db.transaction(async (transaction) => {
    const user = await User.findOne({
      attributes: ["id"],
      where: { id: userData.id, password: userData.password },
      transaction,
      lock: transaction.LOCK.SHARE,
    });

    if (!user) return null;

    return createPasswordSession(user.id, transaction);
  });

  if (!pair) {
    return res.status(403).json({ message: "Invalid username or password." });
  }

  const { token, refreshToken } = pair;

  res.set("Cache-Control", "no-store");
  res.status(200).json({
    message: `${userData.user_name} -> '${userData.email}' logged in.`,
    token,
    refreshToken,
  });
};

const refreshPasswordSession = async (req, res) => {
  res.set("Cache-Control", "no-store");

  const pair = await renewPasswordSession(req.body?.refreshToken);

  if (!pair) {
    return res.status(401).json({ message: "Sign-in required." });
  }

  return res.status(200).json(pair);
};

const logoutPasswordSession = async (req, res) => {
  await revokePasswordSession(req.body?.refreshToken);
  return res.sendStatus(204);
};

const resetPassword = async (req, res) => {
  const { userName, password, newPassword } = req.userNorm;
  const foundUser = await User.findOne({
    where: {
      id: req.user.id,
      user_name: userName,
    },
  });

  if (!foundUser?.password) {
    return res.status(403).json({ message: "Invalid username or password." });
  }

  const verifyPwd = await bcrypt.compare(password, foundUser.password);
  if (!verifyPwd) {
    return res.status(403).json({ message: "Invalid username or password." });
  }

  // Prevent upload to the same password
  const samePwd = await bcrypt.compare(newPassword, foundUser.password);
  if (samePwd) {
    return res.status(403).json({ message: "Try other new password" });
  }

  const newHash = await bcrypt.hash(newPassword, SALT);

  const changed = await db.transaction(async (transaction) => {
    const [updatedCount] = await User.update(
      { password: newHash },
      {
        where: { id: foundUser.id, password: foundUser.password },
        transaction,
      },
    );

    if (updatedCount === 0) return false;

    await PasswordSession.destroy({
      where: { user_id: foundUser.id },
      transaction,
    });

    return true;
  });

  if (!changed) {
    return res.status(409).json({
      message:
        "Your password changed during this request. Please sign in again.",
    });
  }

  res.status(200).json({
    message: `${userName} password updated.`,
  });
};

module.exports = {
  registerUser,
  logUser,
  resetPassword,
  refreshPasswordSession,
  logoutPasswordSession,
};
