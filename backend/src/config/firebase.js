const admin = require('firebase-admin');
const env = require('../config/env');

let firebaseEnabled = false;

function initFirebase() {
  if (admin.apps.length > 0) {
    firebaseEnabled = true;
    return;
  }

  try {
    if (env.firebase.serviceAccountJson) {
      const creds = JSON.parse(env.firebase.serviceAccountJson);
      admin.initializeApp({
        credential: admin.credential.cert(creds),
      });
      firebaseEnabled = true;
      console.log('[Firebase] Admin SDK initialized via serviceAccountJson');
    } else if (env.firebase.projectId && env.firebase.clientEmail && env.firebase.privateKey) {
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId: env.firebase.projectId,
          clientEmail: env.firebase.clientEmail,
          privateKey: env.firebase.privateKey,
        }),
      });
      firebaseEnabled = true;
      console.log('[Firebase] Admin SDK initialized via env credentials');
    } else {
      console.warn('[Firebase] Credentials not configured. Using dev Mobile OTP fallback in non-production.');
    }
  } catch (err) {
    console.error('[Firebase] Failed to initialize Admin SDK:', err.message);
  }
}

initFirebase();

async function verifyFirebaseIdToken(idToken) {
  if (!firebaseEnabled) {
    throw new Error('Firebase Admin SDK is not configured on the server.');
  }
  return admin.auth().verifyIdToken(idToken);
}

module.exports = {
  isFirebaseEnabled: () => firebaseEnabled,
  verifyFirebaseIdToken,
};
