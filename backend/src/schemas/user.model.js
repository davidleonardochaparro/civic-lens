const { db, DataTypes } = require("../db");

const User = db.define(
  "user",
  {
    user_name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    google_sub: {
      type: DataTypes.STRING(255),
      allowNull: true,
      unique: true,
    },
    first_name: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    last_name: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    photo: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    email: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
      validate: {
        is: /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
      },
    },
    password: {
      type: DataTypes.STRING(150),
      allowNull: true,
      validate: {
        min: 8,
      },
    },
    role: {
      type: DataTypes.ENUM("viewer", "editor", "admin"),
      allowNull: false,
      defaultValue: "viewer",
    },
  },
  {
    timestamps: true,
  },
);

module.exports = { User };
