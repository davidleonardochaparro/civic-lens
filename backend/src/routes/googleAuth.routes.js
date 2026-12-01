// Node modules
const router = require("express").Router();

// Controllers

// Routes
router.get("/auth/google", googleAuth);

router.get("/auth/google/callback", googleAuthCallback);

router.get("/me", getUser);

router.post("/auth/logout", logout);

router.post("auth/refresh", refreshSession);

module.exports = router;
