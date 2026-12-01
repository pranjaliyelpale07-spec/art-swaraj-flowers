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
import { auth, db, isFirebaseConfigured } from '../Firebase/config';

const AuthContext = createContext(null);

async function resolveAdminRole(firebaseUser) {
  if (!firebaseUser) return false;
  try {
    const tokenResult = await firebaseUser.getIdTokenResult(true);
    if (tokenResult?.claims?.admin === true) return true;
  } catch {
    // Fall back to allowlist check
  }
  if (db) {
    try {
      const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
      if (adminSnap.exists()) return true;
    } catch {
      return false;
    }
  }
  return false;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authLoading, setAuthLoading] = useState(isFirebaseConfigured);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setAuthLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (!firebaseUser) {
        setProfile(null);
        setIsAdmin(false);
        setAuthLoading(false);
        return;
      }

      try {
        const [adminFlag, userSnap] = await Promise.all([
          resolveAdminRole(firebaseUser),
          db ? getDoc(doc(db, 'users', firebaseUser.uid)) : Promise.resolve(null),
        ]);
        setIsAdmin(adminFlag);
        if (userSnap && userSnap.exists()) {
          setProfile(userSnap.data());
        } else {
          setProfile({
            uid: firebaseUser.uid,
            name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Valued Guest',
            email: firebaseUser.email || '',
            phone: '',
          });
        }
      } catch {
        setIsAdmin(false);
      } finally {
        setAuthLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const registerCustomer = async ({ name, email, phone, password }) => {
    if (!isFirebaseConfigured || !auth || !db) {
      throw new Error(
        'Firebase Authentication is not configured yet. Please add your VITE_FIREBASE_* credentials in .env.'
      );
    }

    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    await updateProfile(cred.user, { displayName: name.trim() });

    // Customer profile stored in Firestore without any admin role fields
    const profilePayload = {
      uid: cred.user.uid,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: String(phone || '').trim(),
      createdAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'users', cred.user.uid), profilePayload);
    setProfile(profilePayload);
    setIsAdmin(false);
    return cred.user;
  };

  const loginCustomer = async (email, password) => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error(
        'Firebase Authentication is not configured yet. Please add your VITE_FIREBASE_* credentials in .env.'
      );
    }
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    return cred.user;
  };

  const loginAdmin = async (email, password) => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error(
        'Firebase Authentication is not configured yet. Configure Firebase Auth and Admin SDK claims first.'
      );
    }
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    const verifiedAdmin = await resolveAdminRole(cred.user);
    if (!verifiedAdmin) {
      await signOut(auth);
      setIsAdmin(false);
      throw new Error(
        'Access denied: This account does not have administrator privileges.'
      );
    }
    setIsAdmin(true);
    return cred.user;
  };

  const logout = async () => {
    if (auth) {
      await signOut(auth);
    }
    setUser(null);
    setProfile(null);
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
        isAdmin,
        authLoading,
        isFirebaseConfigured,
        registerCustomer,
        loginCustomer,
        loginAdmin,
        logout,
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
