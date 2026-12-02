"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.addColumn(
        "users",
        "google_sub",
        {
          type: Sequelize.STRING(255),
          allowNull: true,
          unique: true,
        },
        { transaction },
      );

      await queryInterface.changeColumn(
        "users",
        "password",
        {
          type: Sequelize.STRING(150),
          allowNull: true,
        },
        { transaction },
      );
    });
    /**
     * Add altering commands here.
     *
     * Example:
     * await queryInterface.createTable('users', { id: Sequelize.INTEGER });
     */
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      // Every user must have a password before this rollback can succeed.
      // If any password is NULL, the transaction rolls back both changes.
      await queryInterface.changeColumn(
        "users",
        "password",
        {
          type: Sequelize.STRING(150),
          allowNull: false,
        },
        { transaction },
      );

      await queryInterface.removeColumn("users", "google_sub", {
        transaction,
      });
    });
    /**
     * Add reverting commands here.
     *
     * Example:
     * await queryInterface.dropTable('users');
     */
  },
};
