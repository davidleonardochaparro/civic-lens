require("dotenv").config();

// Migrations use the same connection string as the app (DB_URL)
const shared = {
  use_env_variable: "DB_URL",
  dialect: "postgres",
};

module.exports = {
  development: shared,
  test: shared,
  production: shared,
};
