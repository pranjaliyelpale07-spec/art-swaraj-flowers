import { createContext, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { adminAuth, adminDb, auth, db, isFirebaseConfigured } from '../Firebase/config';

const AuthContext = createContext(null);
export const CUSTOMER_EMAIL_DOMAIN = 'customer.artswaraj.local';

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

async function resolveAdminRole(firebaseUser, targetDb = adminDb || db) {
  if (!firebaseUser) return false;
  try {
    const tokenResult = await firebaseUser.getIdTokenResult(true);
    if (tokenResult?.claims?.admin === true) return true;
  } catch {
    // Fall back to allowlist check
  }
  if (targetDb) {
    try {
      const adminSnap = await getDoc(doc(targetDb, 'admins', firebaseUser.uid));
      if (adminSnap.exists()) return true;
    } catch {
      return false;
    }
  }
  return false;
}

export function AuthProvider({ children }) {
  // Customer storefront session (auth)
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [authLoading, setAuthLoading] = useState(isFirebaseConfigured);

  // Isolated Admin Portal session (adminAuth)
  const [adminUser, setAdminUser] = useState(null);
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
        const isAdminAccount = await resolveAdminRole(firebaseUser, db);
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
        const verified = await resolveAdminRole(firebaseAdmin, adminDb);
        if (!verified) {
          await signOut(adminAuth);
          setAdminUser(null);
          setIsAdmin(false);
        } else {
          setAdminUser(firebaseAdmin);
          setIsAdmin(true);
        }
      } catch {
        setAdminUser(null);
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
    const isAdminAccount = await resolveAdminRole(cred.user, db);
    if (isAdminAccount) {
      await signOut(auth);
      throw new Error(
        'Admin Dashboard account cannot be used for Customer Sign In. Please use a separate Customer Username & Password or Create Account.'
      );
    }
    return cred.user;
  };

  const loginAdmin = async (email, password) => {
    if (!isFirebaseConfigured || !adminAuth) {
      throw new Error(
        'Firebase Authentication is not configured yet. Configure Firebase Auth and Admin SDK claims first.'
      );
    }
    const cred = await signInWithEmailAndPassword(adminAuth, email.trim(), password);
    const verifiedAdmin = await resolveAdminRole(cred.user, adminDb);
    if (!verifiedAdmin) {
      await signOut(adminAuth);
      setAdminUser(null);
      setIsAdmin(false);
      throw new Error(
        'Access denied: This account does not have administrator privileges.'
      );
    }
    setAdminUser(cred.user);
    setIsAdmin(true);
    return cred.user;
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
        isAdmin,
        adminLoading,
        isFirebaseConfigured,
        registerCustomer,
        loginCustomer,
        loginAdmin,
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
