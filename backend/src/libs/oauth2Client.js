// Node modules
const { google } = require("googleapis");

// Config
const { googleAuthCreds } = require("../config/index.js");

function createOAuth2Client() {
  return new google.auth.OAuth2(
    googleAuthCreds.CLIENT_ID,
    googleAuthCreds.CLIENT_SECRET,
    googleAuthCreds.REDIRECT_URL,
  );
}

module.exports = { createOAuth2Client };
