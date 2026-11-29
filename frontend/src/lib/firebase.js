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
  apiKey: "AIzaSyAzYOO3dMVffp7SCc1RIztCym6Ln3SB9Wk",
  authDomain: "voiceok.firebaseapp.com",
  projectId: "voiceok",
  storageBucket: "voiceok.firebasestorage.app",
  messagingSenderId: "267709372044",
  appId: "1:267709372044:web:76d61400f06d67c0e74da9",
  measurementId: "G-PJHL7G9G1H"
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApps()[0];
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

googleProvider.setCustomParameters({
  prompt: 'select_account',
});

/**
 * Sign in with Google Popup
 */
export async function loginWithGoogle() {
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
    // Provide clean fallback if popup was blocked or domain not yet authorized in Firebase Console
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
  if (typeof window === 'undefined') return null;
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
