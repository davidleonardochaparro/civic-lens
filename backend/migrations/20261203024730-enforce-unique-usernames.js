"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query(`
      CREATE UNIQUE INDEX "users_user_name_lower_unique"
      ON "public"."users" (LOWER("user_name"));
    `);
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query(`
      DROP INDEX "public"."users_user_name_lower_unique";
    `);
  },
};
