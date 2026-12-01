/**
 * Trusted Server-Side Admin Setup Script for ART SWARAJ FLOWERS
 *
 * Usage:
 *   1. Download a Firebase Service Account JSON key from Firebase Console -> Project Settings -> Service Accounts
 *   2. Save it securely outside the repo (NEVER commit it!) and set:
 *      $env:GOOGLE_APPLICATION_CREDENTIALS="C:\path\to\service-account.json"
 *   3. Run:
 *      node scripts/set-admin.mjs admin@artswarajflowers.com
 */
import { initializeApp, applicationDefault } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

const adminEmail = process.argv[2];

if (!adminEmail) {
  console.error('Error: Please provide the admin email address.');
  console.error('Example: node scripts/set-admin.mjs owner@artswarajflowers.com');
  process.exit(1);
}

initializeApp({
  credential: applicationDefault(),
});

async function grantAdminPrivileges(email) {
  const auth = getAuth();
  const db = getFirestore();

  const user = await auth.getUserByEmail(email);
  await auth.setCustomUserClaims(user.uid, { admin: true });

  await db.collection('admins').doc(user.uid).set(
    {
      uid: user.uid,
      email: user.email,
      role: 'admin',
      grantedAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  console.log(`Success: Admin custom claim and allowlist entry created for ${user.email} (${user.uid}).`);
  console.log('Ask the admin user to sign out and sign back in to refresh their ID token.');
}

grantAdminPrivileges(adminEmail).catch((err) => {
  console.error('Failed to configure admin:', err.message);
  process.exit(1);
});
