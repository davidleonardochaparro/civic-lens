// Node modules
require("dotenv").config();

// Custom modules
const { app, db, sessionStore } = require("./src/app");
const { common } = require("./src/config/index.js");

async function start() {
  // 1. Fail fast if the database is unreachable
  await db.authenticate();

  // 2. The schema comes from migrations; only the session store
  //    creates its own table here (CREATE TABLE IF NOT EXISTS)
  await sessionStore.sync();
  console.log("[database] connected");

  // 3. Only now accept requests
  const server = app.listen(common.PORT, common.HOST, (error) => {
    if (error) {
      // e.g. EADDRINUSE: Express 5 passes listen errors here
      console.error("[server] could not start:", error.message);
      process.exit(1);
    }
    console.log(`[server] is running on ${common.HOST}:${common.PORT}`);
  });

  // 4. Graceful shutdown: systemd sends SIGTERM on stop/restart
  function shutdown(signal) {
    console.log(`[server] ${signal} received, shutting down`);

    server.close(async () => {
      try {
        await db.close();
      } finally {
        process.exit(0);
      }
    });

    // If open connections don't finish within 10 s, exit anyway
    setTimeout(() => process.exit(1), 10_000).unref();
  }

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

start().catch((error) => {
  console.error("[server] startup failed:", error);
  process.exit(1);
});
