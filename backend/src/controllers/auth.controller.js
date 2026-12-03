const { User } = require("../schemas/user.model");
const { Sequelize } = require("../db");
const { UniqueConstraintError } = require("sequelize");
const { randomBytes } = require("node:crypto");
const jwt = require("jsonwebtoken");
const JWT_KEY = process.env.JWT_KEY;
const bcrypt = require("bcrypt");
const SALT = Number(process.env.SALT);

const registerUser = async (req, res) => {
  let { userName, email, password } = req.userNorm;

  const foundEmail = await User.findOne({ where: { email } });

  if (foundEmail) {
    return res.status(409).json({
      message: "email already registered",
    });
  }

  const passwordHash = await bcrypt.hash(password, SALT);
  let newUser;

  for (let attempt = 0; attempt < 3; attempt++) {
    const candidate =
      attempt === 0
        ? userName
        : `${userName.slice(0, 11)}.${randomBytes(5).toString("hex")}`;

    try {
      newUser = await User.create({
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

  if (!newUser) {
    return res.status(409).json({
      message: "Could not assign a username. Please try registering again.",
    });
  }

  const token = jwt.sign({ id: newUser.dataValues.id }, JWT_KEY, {
    expiresIn: "3h",
  });

  res.status(200).json({
    message: "User registered",
    user: {
      id: newUser.id,
      user_name: newUser.user_name,
      email: newUser.email,
    },
    token: token,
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

  const token = jwt.sign({ id: userData.id }, JWT_KEY, { expiresIn: "3h" });

  res.status(200).json({
    message: `${userData.user_name} -> '${userData.email}' logged in.`,
    token: token,
  });
};

const resetPassword = async (req, res) => {
  const { userName, password, newPassword } = req.userNorm;
  let foundUser = await User.findOne({ where: { user_name: userName } });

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

  foundUser.password = bcrypt.hashSync(newPassword, SALT);
  await foundUser.save();

  res.status(200).json({
    message: `${userName} password updated.`,
  });
};

module.exports = { registerUser, logUser, resetPassword };
