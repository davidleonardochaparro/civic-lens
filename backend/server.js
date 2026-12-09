// Node modules
require("dotenv").config();

// Custom modules
const { app, db } = require("./src/app");
const { common } = require("./src/config/index.js");

const PORT = common.PORT;
const HOST = common.HOST;

app.listen(PORT, HOST, async () => {
  try {
    await db.authenticate(); // Checks if sequelize can connect to the db
    await db.sync();
    console.log(`[server] is running on ${HOST}:${PORT}`);
    console.log(`[database] running`);
  } catch (error) {
    console.error(error);
  }
});
