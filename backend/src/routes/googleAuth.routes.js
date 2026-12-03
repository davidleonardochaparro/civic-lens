// Node modules
const router = require("express").Router();

// Controllers
const {
  googleAuth,
  googleAuthCallback,
  getUser,
  refreshSession,
  logout,
} = require("../controllers/googleAuth.controller.js");

// Routes

router.get("/auth/google", googleAuth);

router.get("/auth/google/callback", googleAuthCallback);

router.get("/me", getUser);

router.post("/auth/refresh", refreshSession);

router.post("/auth/logout", logout);

module.exports = router;
