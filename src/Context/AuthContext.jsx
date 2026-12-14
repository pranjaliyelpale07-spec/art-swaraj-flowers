import { createContext, useContext, useEffect, useState } from 'react';
import { deleteApp, initializeApp } from 'firebase/app';
import {
  EmailAuthProvider,
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import {
  adminAuth,
  adminDb,
  auth,
  db,
  firebaseConfig,
  isFirebaseConfigured,
} from '../Firebase/config';

const AuthContext = createContext(null);
export const CUSTOMER_EMAIL_DOMAIN = 'customer.artswaraj.local';
export const ADMIN_EMAIL_DOMAIN = 'admin.artswaraj.local';
const ADMIN_BRANCH_STORAGE_KEY = 'art_swaraj_admin_branch_v1';

export function toAdminFirebaseEmail(usernameOrEmail) {
  const raw = String(usernameOrEmail || '').trim().toLowerCase();
  if (!raw) {
    throw new Error('Please enter an admin username or email.');
  }
  if (raw.includes('@')) {
    return {
      firebaseEmail: raw,
      displayUsername: raw,
      isSynthetic: raw.endsWith(`@${ADMIN_EMAIL_DOMAIN}`),
    };
  }
  const clean = raw.replace(/[^a-z0-9._-]/g, '');
  if (clean.length < 3) {
    throw new Error('Admin username must be at least 3 characters (letters, numbers, ".", "_", "-").');
  }
  return {
    firebaseEmail: `${clean}@${ADMIN_EMAIL_DOMAIN}`,
    displayUsername: clean,
    isSynthetic: true,
  };
}

export function formatAdminIdentity(email, adminProfile) {
  if (adminProfile?.username) {
    return adminProfile.username;
  }
  const str = String(email || '');
  if (str.toLowerCase().endsWith(`@${ADMIN_EMAIL_DOMAIN}`)) {
    return str.split('@')[0];
  }
  return str;
}

export function toCustomerFirebaseEmail(usernameOrEmail) {
  const raw = String(usernameOrEmail || '').trim().toLowerCase();
  if (!raw) {
    throw new Error('Please enter a username.');
  }
  if (raw.includes('@')) {
    return {
      firebaseEmail: raw,
      displayUsername: raw.split('@')[0],
      isSynthetic: raw.endsWith(`@${CUSTOMER_EMAIL_DOMAIN}`),
    };
  }
  const clean = raw.replace(/[^a-z0-9._-]/g, '');
  if (clean.length < 3) {
    throw new Error('Username must be at least 3 characters (letters, numbers, ".", "_", "-").');
  }
  return {
    firebaseEmail: `${clean}@${CUSTOMER_EMAIL_DOMAIN}`,
    displayUsername: clean,
    isSynthetic: true,
  };
}

export function isSyntheticCustomerEmail(email) {
  return String(email || '').toLowerCase().endsWith(`@${CUSTOMER_EMAIL_DOMAIN}`);
}

export function formatCustomerIdentity(email, profile) {
  if (profile?.username && isSyntheticCustomerEmail(email || profile?.email)) {
    return `@${profile.username}`;
  }
  if (isSyntheticCustomerEmail(email)) {
    return `@${String(email).split('@')[0]}`;
  }
  return profile?.email || email || '';
}

async function resolveAdminInfo(firebaseUser, targetDb = adminDb || db) {
  if (!firebaseUser) return { isAdmin: false, profile: null };
  let hasClaim = false;
  try {
    const tokenResult = await firebaseUser.getIdTokenResult(true);
    if (tokenResult?.claims?.admin === true) hasClaim = true;
  } catch {
    // Fall back to allowlist check
  }
  if (targetDb) {
    try {
      const adminSnap = await getDoc(doc(targetDb, 'admins', firebaseUser.uid));
      if (adminSnap.exists()) {
        return { isAdmin: true, profile: adminSnap.data() };
      }
    } catch {
      return { isAdmin: hasClaim, profile: null };
    }
  }
  return { isAdmin: hasClaim, profile: null };
}

function getSavedAdminBranch() {
  try {
    const val = sessionStorage.getItem(ADMIN_BRANCH_STORAGE_KEY);
    return val === 'goa' || val === 'sangli' || val === 'all' ? val : 'all';
  } catch {
    return 'all';
  }
}

function setSavedAdminBranch(branch) {
  try {
    sessionStorage.setItem(ADMIN_BRANCH_STORAGE_KEY, branch);
  } catch {
    // Ignore storage errors
  }
}

export function AuthProvider({ children }) {
  // Customer storefront session (auth)
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [authLoading, setAuthLoading] = useState(isFirebaseConfigured);

  // Isolated Admin Portal session (adminAuth)
  const [adminUser, setAdminUser] = useState(null);
  const [adminProfile, setAdminProfile] = useState(null);
  const [adminBranch, setAdminBranch] = useState(getSavedAdminBranch);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminLoading, setAdminLoading] = useState(isFirebaseConfigured);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setAuthLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null);
        setProfile(null);
        setAuthLoading(false);
        return;
      }

      try {
        const { isAdmin: isAdminAccount } = await resolveAdminInfo(firebaseUser, db);
        if (isAdminAccount) {
          // Never allow Admin Dashboard credentials on the Customer storefront session
          await signOut(auth);
          setUser(null);
          setProfile(null);
          setAuthLoading(false);
          return;
        }

        setUser(firebaseUser);
        const userSnap = db ? await getDoc(doc(db, 'users', firebaseUser.uid)) : null;
        if (userSnap && userSnap.exists()) {
          setProfile(userSnap.data());
        } else {
          const fallbackName =
            firebaseUser.displayName ||
            firebaseUser.email?.split('@')[0] ||
            'Valued Guest';
          setProfile({
            uid: firebaseUser.uid,
            username: fallbackName,
            name: fallbackName,
            email: firebaseUser.email || '',
            phone: '',
          });
        }
      } catch {
        setUser(firebaseUser);
      } finally {
        setAuthLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured || !adminAuth) {
      setAdminLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(adminAuth, async (firebaseAdmin) => {
      if (!firebaseAdmin) {
        setAdminUser(null);
        setIsAdmin(false);
        setAdminLoading(false);
        return;
      }

      try {
        const { isAdmin: verified, profile: admProfile } = await resolveAdminInfo(
          firebaseAdmin,
          adminDb
        );
        if (!verified) {
          await signOut(adminAuth);
          setAdminUser(null);
          setAdminProfile(null);
          setIsAdmin(false);
        } else {
          setAdminUser(firebaseAdmin);
          setAdminProfile(admProfile);
          const docBranch = admProfile?.branch;
          if (docBranch === 'sangli' || docBranch === 'goa') {
            setAdminBranch(docBranch);
            setSavedAdminBranch(docBranch);
          }
          setIsAdmin(true);
        }
      } catch {
        setAdminUser(null);
        setAdminProfile(null);
        setIsAdmin(false);
      } finally {
        setAdminLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const registerCustomer = async ({ username, name, email, phone, password }) => {
    if (!isFirebaseConfigured || !auth || !db) {
      throw new Error(
        'Firebase Authentication is not configured yet. Please add your VITE_FIREBASE_* credentials in .env.'
      );
    }

    const { firebaseEmail, displayUsername } = toCustomerFirebaseEmail(username || email);
    const displayName = String(name || displayUsername).trim();

    const cred = await createUserWithEmailAndPassword(auth, firebaseEmail, password);
    await updateProfile(cred.user, { displayName });

    // Customer profile stored in Firestore without any admin role fields
    const profilePayload = {
      uid: cred.user.uid,
      username: displayUsername,
      name: displayName,
      email: firebaseEmail,
      phone: String(phone || '').trim(),
      createdAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'users', cred.user.uid), profilePayload);
    setProfile(profilePayload);
    return cred.user;
  };

  const loginCustomer = async (usernameOrEmail, password) => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error(
        'Firebase Authentication is not configured yet. Please add your VITE_FIREBASE_* credentials in .env.'
      );
    }
    const { firebaseEmail } = toCustomerFirebaseEmail(usernameOrEmail);
    const cred = await signInWithEmailAndPassword(auth, firebaseEmail, password);
    const { isAdmin: isAdminAccount } = await resolveAdminInfo(cred.user, db);
    if (isAdminAccount) {
      await signOut(auth);
      throw new Error(
        'Admin Dashboard account cannot be used for Customer Sign In. Please use a separate Customer Username & Password or Create Account.'
      );
    }
    return cred.user;
  };

  const loginAdmin = async (usernameOrEmail, password, requestedBranch = null) => {
    if (!isFirebaseConfigured || !adminAuth) {
      throw new Error(
        'Firebase Authentication is not configured yet. Configure Firebase Auth and Admin SDK claims first.'
      );
    }
    const targetBranch =
      requestedBranch === 'goa' || requestedBranch === 'sangli' ? requestedBranch : 'all';
    const { firebaseEmail } = toAdminFirebaseEmail(usernameOrEmail);
    const cred = await signInWithEmailAndPassword(adminAuth, firebaseEmail, password);
    const { isAdmin: verifiedAdmin, profile: admProfile } = await resolveAdminInfo(
      cred.user,
      adminDb
    );
    if (!verifiedAdmin) {
      await signOut(adminAuth);
      setAdminUser(null);
      setAdminProfile(null);
      setIsAdmin(false);
      throw new Error(
        'Access denied: This account does not have administrator privileges.'
      );
    }

    const assignedBranch = admProfile?.branch;
    if (
      targetBranch !== 'all' &&
      assignedBranch &&
      assignedBranch !== 'all' &&
      assignedBranch !== targetBranch
    ) {
      await signOut(adminAuth);
      setAdminUser(null);
      setAdminProfile(null);
      setIsAdmin(false);
      const assignedLabel = assignedBranch === 'goa' ? 'Goa' : 'Sangli';
      throw new Error(
        `This username & password belongs to ${assignedLabel} Dashboard. Please open ${assignedLabel} Admin to sign in.`
      );
    }

    const resolvedBranch =
      assignedBranch === 'sangli' || assignedBranch === 'goa' ? assignedBranch : targetBranch;
    setSavedAdminBranch(resolvedBranch);
    setAdminBranch(resolvedBranch);
    setAdminUser(cred.user);
    setAdminProfile(admProfile);
    setIsAdmin(true);
    return { user: cred.user, branch: resolvedBranch };
  };

  const saveBranchAdminCredential = async ({
    targetBranch,
    newUsernameOrEmail,
    newPassword,
    currentPassword = '',
  }) => {
    if (!isFirebaseConfigured || !adminAuth || !adminDb || !adminUser) {
      throw new Error('Admin session is not active.');
    }
    const branchKey = targetBranch === 'goa' ? 'goa' : 'sangli';
    if (!newPassword || newPassword.length < 6) {
      throw new Error('Password must be at least 6 characters.');
    }
    const { firebaseEmail, displayUsername } = toAdminFirebaseEmail(newUsernameOrEmail);
    const existingSnap = await getDocs(collection(adminDb, 'admins'));
    const existingBranchDocs = existingSnap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter((d) => d.branch === branchKey);

    // Case 1: Updating password for the currently signed-in admin email/username
    if (adminUser.email && adminUser.email.toLowerCase() === firebaseEmail) {
      if (currentPassword) {
        const credential = EmailAuthProvider.credential(adminUser.email, currentPassword);
        await reauthenticateWithCredential(adminUser, credential);
      }
      await updatePassword(adminUser, newPassword);
      const updatedDoc = {
        uid: adminUser.uid,
        username: displayUsername,
        email: firebaseEmail,
        branch: branchKey,
        role: 'admin',
        updatedAt: serverTimestamp(),
      };
      await setDoc(doc(adminDb, 'admins', adminUser.uid), updatedDoc, { merge: true });
      if (branchKey === adminBranch) {
        setAdminProfile((prev) => ({ ...prev, ...updatedDoc }));
      }
      return {
        branch: branchKey,
        username: displayUsername,
        email: firebaseEmail,
      };
    }

    // Case 2: Creating or rotating Firebase Auth user for this branch via isolated provisioning app
    const provApp = initializeApp(firebaseConfig, `admin-provision-${Date.now()}`);
    const provAuth = getAuth(provApp);
    try {
      let targetUser = null;
      try {
        const created = await createUserWithEmailAndPassword(provAuth, firebaseEmail, newPassword);
        targetUser = created.user;
      } catch (createErr) {
        if (createErr?.code === 'auth/email-already-in-use') {
          if (!currentPassword) {
            throw new Error(
              'This username/email already exists in Firebase Authentication. Enter its current password to update it, or pick a new unique username.'
            );
          }
          const signed = await signInWithEmailAndPassword(provAuth, firebaseEmail, currentPassword);
          await updatePassword(signed.user, newPassword);
          targetUser = signed.user;
        } else {
          throw createErr;
        }
      }

      await updateProfile(targetUser, {
        displayName: `${branchKey === 'goa' ? 'Goa' : 'Sangli'} Admin (${displayUsername})`,
      });

      const newAdminPayload = {
        uid: targetUser.uid,
        username: displayUsername,
        email: firebaseEmail,
        branch: branchKey,
        role: 'admin',
        updatedAt: serverTimestamp(),
      };
      await setDoc(doc(adminDb, 'admins', targetUser.uid), newAdminPayload, { merge: true });

      // Remove old branch-specific admin records for this branch (other than current active UID)
      for (const oldDoc of existingBranchDocs) {
        if (oldDoc.id !== targetUser.uid && oldDoc.id !== adminUser.uid) {
          await deleteDoc(doc(adminDb, 'admins', oldDoc.id));
        }
      }

      // If admin replaced their own currently active branch account, switch session to the new account
      if (adminProfile?.branch === branchKey && adminUser.uid !== targetUser.uid) {
        const oldUid = adminUser.uid;
        await signInWithEmailAndPassword(adminAuth, firebaseEmail, newPassword);
        await deleteDoc(doc(adminDb, 'admins', oldUid));
      }

      return {
        branch: branchKey,
        username: displayUsername,
        email: firebaseEmail,
      };
    } finally {
      try {
        await signOut(provAuth);
      } catch {
        // Ignore cleanup signout errors
      }
      try {
        await deleteApp(provApp);
      } catch {
        // Ignore cleanup errors
      }
    }
  };

  const logout = async () => {
    if (auth) {
      await signOut(auth);
    }
    setUser(null);
    setProfile(null);
  };

  const logoutAdmin = async () => {
    if (adminAuth) {
      await signOut(adminAuth);
    }
    setAdminUser(null);
    setAdminProfile(null);
    setIsAdmin(false);
  };

  const resetPassword = async (email) => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error(
        'Firebase Authentication is not configured yet. Please configure .env keys first.'
      );
    }
    await sendPasswordResetEmail(auth, email.trim());
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authLoading,
        adminUser,
        adminProfile,
        adminBranch,
        setAdminBranch: (b) => {
          const next = b === 'goa' ? 'goa' : 'sangli';
          setSavedAdminBranch(next);
          setAdminBranch(next);
        },
        isAdmin,
        adminLoading,
        isFirebaseConfigured,
        registerCustomer,
        loginCustomer,
        loginAdmin,
        saveBranchAdminCredential,
        logout,
        logoutAdmin,
        resetPassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
