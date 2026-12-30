// Adds settings to app.json that depend on files only present once accounts are set up.
const fs = require('fs');
const path = require('path');

module.exports = ({ config }) => {
  // Android push notifications: Firebase's config file (see SETUP.md, step 4).
  if (fs.existsSync(path.join(__dirname, 'google-services.json'))) {
    config.android = { ...config.android, googleServicesFile: './google-services.json' };
  }
  // The demo used by the automatic checks must not download the family's real version.
  if (process.env.EXPO_PUBLIC_SUPABASE_URL === '') {
    config.updates = { ...config.updates, enabled: false };
  }
  return config;
};
