// Usage: GOOGLE_APPLICATION_CREDENTIALS=./service-account.json node setAdmin.js <uid> [remove]
// Grants/removes the admin custom claim. Run from a trusted machine only. The user must sign out/in to refresh the token.
const admin = require('firebase-admin');
admin.initializeApp();
const [uid, flag] = process.argv.slice(2);
if (!uid) { console.error('uid required'); process.exit(1); }
admin.auth().setCustomUserClaims(uid, flag === 'remove' ? { admin: false } : { admin: true })
  .then(() => { console.log(`admin=${flag !== 'remove'} for ${uid}`); process.exit(0); })
  .catch(e => { console.error(e.message); process.exit(1); });
