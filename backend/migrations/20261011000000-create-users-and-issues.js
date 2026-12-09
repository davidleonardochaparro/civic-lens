"use strict";

/**
 * Baseline: creates "users" and "issues" exactly as they existed before
 * the first migration (20261011172019-add-role-to-users). Those tables were
 * originally created by sequelize.sync(), so no migration created them.
 * Every later migration builds on top of this one.
 */

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.createTable(
        "users",
        {
          id: {
            type: Sequelize.INTEGER,
            allowNull: false,
            autoIncrement: true,
            primaryKey: true,
          },
          user_name: {
            type: Sequelize.STRING(100),
            allowNull: false,
          },
          email: {
            // Widened to 254 by 20261203023954-widen-user-email
            type: Sequelize.STRING(100),
            allowNull: false,
            unique: true,
          },
          password: {
            // Made nullable by 20261201235345-add-google-users
            type: Sequelize.STRING(150),
            allowNull: false,
          },
          createdAt: {
            type: Sequelize.DATE,
            allowNull: false,
          },
          updatedAt: {
            type: Sequelize.DATE,
            allowNull: false,
          },
        },
        { transaction },
      );

      await queryInterface.createTable(
        "issues",
        {
          id: {
            type: Sequelize.INTEGER,
            allowNull: false,
            autoIncrement: true,
            primaryKey: true,
          },
          title: {
            type: Sequelize.STRING(255),
            allowNull: false,
          },
          description: {
            type: Sequelize.TEXT,
            allowNull: false,
          },
          category: {
            type: Sequelize.STRING(100),
            allowNull: false,
          },
          status: {
            type: Sequelize.STRING(100),
            allowNull: false,
          },
          createdAt: {
            type: Sequelize.DATE,
            allowNull: false,
          },
          updatedAt: {
            type: Sequelize.DATE,
            allowNull: false,
          },
          votes: {
            // Legacy column: counts now come from "issue_votes"
            type: Sequelize.INTEGER,
            allowNull: false,
            defaultValue: 0,
          },
        },
        { transaction },
      );
    });
  },

  async down(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.dropTable("issues", { transaction });
      await queryInterface.dropTable("users", { transaction });
    });
  },
};
