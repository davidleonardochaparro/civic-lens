"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE "users"
      ALTER COLUMN "email" TYPE VARCHAR(254);
    `);
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query(`
      ALTER TABLE "users"
      ALTER COLUMN "email" TYPE VARCHAR(100);
    `);
  },
};
