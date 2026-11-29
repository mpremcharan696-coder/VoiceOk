import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendSignInLinkToEmail,
  isSignInWithEmailLink,
  signInWithEmailLink,
  signOut,
} from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'voiceok.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'voiceok',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'voiceok.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || '',
};

let app = null;
export let auth = null;
export let googleProvider = null;

if (firebaseConfig.apiKey) {
  try {
    app = !getApps().length ? initializeApp(firebaseConfig) : getApps()[0];
    auth = getAuth(app);
    googleProvider = new GoogleAuthProvider();
    googleProvider.setCustomParameters({
      prompt: 'select_account',
    });
  } catch (err) {
    console.warn('Firebase initialization skipped:', err);
  }
}

/**
 * Sign in with Google Popup
 */
export async function loginWithGoogle() {
  if (!auth || !googleProvider) {
    return {
      success: false,
      error: 'Google Sign-In is not configured. Please use 1-Tap Biometric Passkey / Phone Lock to sign in.',
    };
  }
  try {
    const result = await signInWithPopup(auth, googleProvider);
    const user = result.user;
    return {
      success: true,
      user: {
        id: user.uid,
        name: user.displayName || user.email?.split('@')[0] || 'Google User',
        email: user.email,
        phone: user.phoneNumber || '',
        photoURL: user.photoURL || '',
        authMethod: 'google',
      },
    };
  } catch (error) {
    console.warn('Firebase Google Auth error:', error);
    return {
      success: false,
      error: error.message || 'Google sign-in failed',
      code: error.code,
    };
  }
}

/**
 * Sign in with Email and Password
 */
export async function loginWithEmailPassword(email, password) {
  if (!auth) {
    return {
      success: false,
      error: 'Email sign-in is not configured. Please use 1-Tap Biometric Passkey / Phone Lock to sign in.',
    };
  }
  try {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    const user = cred.user;
    return {
      success: true,
      user: {
        id: user.uid,
        name: user.displayName || email.split('@')[0],
        email: user.email,
        phone: user.phoneNumber || '',
        authMethod: 'email_password',
      },
    };
  } catch (error) {
    return {
      success: false,
      error: error.message || 'Invalid email or password',
      code: error.code,
    };
  }
}

/**
 * Register / Create Account with Email and Password
 */
export async function registerWithEmailPassword(email, password, displayName = '') {
  if (!auth) {
    return {
      success: false,
      error: 'Email registration is not configured. Please use 1-Tap Biometric Passkey / Phone Lock to sign in.',
    };
  }
  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    const user = cred.user;
    return {
      success: true,
      user: {
        id: user.uid,
        name: displayName || email.split('@')[0],
        email: user.email,
        phone: '',
        authMethod: 'email_password',
      },
    };
  } catch (error) {
    return {
      success: false,
      error: error.message || 'Registration failed',
      code: error.code,
    };
  }
}

/**
 * Send Passwordless Email Sign-In Link
 */
export async function sendPasswordlessEmail(email) {
  if (!auth) {
    return {
      success: false,
      error: 'Passwordless email is not configured. Please use 1-Tap Biometric Passkey / Phone Lock.',
    };
  }
  const actionCodeSettings = {
    url: typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000',
    handleCodeInApp: true,
  };
  try {
    await sendSignInLinkToEmail(auth, email, actionCodeSettings);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('voiceok_email_for_signin', email);
    }
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error.message || 'Could not send sign-in link',
      code: error.code,
    };
  }
}

/**
 * Complete Passwordless Sign-In if returning from link
 */
export async function completePasswordlessSignIn() {
  if (!auth || typeof window === 'undefined') return null;
  if (isSignInWithEmailLink(auth, window.location.href)) {
    let email = window.localStorage.getItem('voiceok_email_for_signin');
    if (!email) {
      email = window.prompt('Please provide your email for confirmation');
    }
    if (email) {
      try {
        const result = await signInWithEmailLink(auth, email, window.location.href);
        window.localStorage.removeItem('voiceok_email_for_signin');
        return {
          id: result.user.uid,
          name: result.user.displayName || email.split('@')[0],
          email: result.user.email,
          authMethod: 'passwordless_link',
        };
      } catch (err) {
        console.warn('Passwordless link error:', err);
      }
    }
  }
  return null;
}
