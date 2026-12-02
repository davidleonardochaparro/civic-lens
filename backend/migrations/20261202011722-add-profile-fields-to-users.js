"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.addColumn(
        "users",
        "first_name",
        { type: Sequelize.STRING(100), allowNull: true },
        { transaction },
      );

      await queryInterface.addColumn(
        "users",
        "last_name",
        { type: Sequelize.STRING(100), allowNull: true },
        { transaction },
      );

      await queryInterface.addColumn(
        "users",
        "photo",
        { type: Sequelize.TEXT, allowNull: true },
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
      await queryInterface.removeColumn("users", "photo", { transaction });
      await queryInterface.removeColumn("users", "last_name", { transaction });
      await queryInterface.removeColumn("users", "first_name", { transaction });
    });
    /**
     * Add reverting commands here.
     *
     * Example:
     * await queryInterface.dropTable('users');
     */
  },
};
