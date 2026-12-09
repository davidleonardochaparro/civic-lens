const { Sequelize, DataTypes } = require("sequelize");
const { dbCreds } = require("./config/index.js");

const db = new Sequelize(dbCreds.DB_URL, {
  logging: false,
});

module.exports = { db, Sequelize, DataTypes };
