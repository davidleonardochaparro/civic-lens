// Node modules
const router = require("express").Router();

// Custom modules
const { db } = require("../db");

// 200 when the API and the database respond, 503 otherwise
router.get("/health", async (req, res) => {
  res.set("Cache-Control", "no-store");

  try {
    await db.query("SELECT 1");
    return res.status(200).json({ status: "ok" });
  } catch (error) {
    console.error("[health] database check failed:", error.message);
    return res.status(503).json({ status: "unavailable" });
  }
});

module.exports = router;
