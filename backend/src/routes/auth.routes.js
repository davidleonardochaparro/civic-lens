// Node modules
const router = require("express").Router();

// Controllers
const {
  registerUser,
  logUser,
  resetPassword,
  refreshPasswordSession,
  logoutPasswordSession,
} = require("../controllers/auth.controller");

// Custom modules
const {
  registerValidation,
  loginValidation,
  resetValidation,
} = require("../middlewares/authValidation");
const validateSession = require("../middlewares/validate");

// Routes
router.post("/auth/register", registerValidation, registerUser);
router.post("/auth/login", loginValidation, logUser);
router.post("/auth/refresh", refreshPasswordSession);
router.post("/auth/logout", logoutPasswordSession);
router.put("/auth/reset", validateSession, resetValidation, resetPassword);

module.exports = router;
