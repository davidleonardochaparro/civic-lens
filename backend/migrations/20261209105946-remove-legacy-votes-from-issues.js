"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    // Vote counts come from "issue_votes"; this column was never used
    await queryInterface.removeColumn("issues", "votes");
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.addColumn("issues", "votes", {
      type: Sequelize.INTEGER,
      allowNull: false,
      defaultValue: 0,
    });
  },
};
