// Email and Google login through Firebase. Firebase only proves who the shopper is; the Go API
// checks that proof and issues the shop's own session, so nothing else depends on Firebase.
// The SDK is loaded on the login page only.

import { ApiError, api, type Customer, type FirebaseConfig } from './api';

export type SignInResult = { token: string; customer: Customer; is_new: boolean };

export type FirebaseLogin = {
  google: () => Promise<SignInResult>;
  /** Resolves to null when the email address still has to be confirmed. */
  login: (email: string, password: string) => Promise<SignInResult | null>;
  signUp: (email: string, password: string) => Promise<null>;
  resendEmail: () => Promise<void>;
  /** Checks whether the link in the email was opened. Null when it was not. */
  checkVerified: () => Promise<SignInResult | null>;
  resetPassword: (email: string) => Promise<void>;
};

export async function loadFirebaseLogin(config: FirebaseConfig): Promise<FirebaseLogin> {
  const [{ getApp, getApps, initializeApp }, fb] = await Promise.all([import('firebase/app'), import('firebase/auth')]);
  const existing = getApps().length > 0;
  const app = existing ? getApp() : initializeApp(config);
  const auth = existing
    ? fb.getAuth(app)
    : fb.initializeAuth(app, { persistence: fb.inMemoryPersistence, popupRedirectResolver: fb.browserPopupRedirectResolver });
  auth.useDeviceLanguage();

  const exchange = async (): Promise<SignInResult> => {
    const user = auth.currentUser;
    if (!user) throw new ApiError(401, 'Please log in again.');
    const id_token = await user.getIdToken(true); // a fresh token carries the current email_verified flag
    const res = await api<SignInResult>('/shop/auth/firebase', { method: 'POST', body: { id_token }, auth: false });
    await fb.signOut(auth).catch(() => undefined);
    return res;
  };

  return {
    google: async () => {
      const provider = new fb.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await fb.signInWithPopup(auth, provider);
      return exchange();
    },
    login: async (email, password) => {
      const { user } = await fb.signInWithEmailAndPassword(auth, email, password);
      if (user.emailVerified) return exchange();
      // The first email may be old or lost. A "too many requests" here only means one was just sent.
      await fb.sendEmailVerification(user).catch(() => undefined);
      return null;
    },
    signUp: async (email, password) => {
      const { user } = await fb.createUserWithEmailAndPassword(auth, email, password);
      await fb.sendEmailVerification(user);
      return null;
    },
    resendEmail: async () => {
      if (!auth.currentUser) throw new ApiError(401, 'Please log in again.');
      await fb.sendEmailVerification(auth.currentUser);
    },
    checkVerified: async () => {
      if (!auth.currentUser) throw new ApiError(401, 'Please log in again.');
      await auth.currentUser.reload();
      return auth.currentUser.emailVerified ? exchange() : null;
    },
    resetPassword: (email) => fb.sendPasswordResetEmail(auth, email),
  };
}

/** A message the shopper can act on. Empty when they simply closed the Google window. */
export function firebaseMessage(err: unknown): string {
  const code = (err as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return '';
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google window. Allow pop-ups for this site and try again.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'The email or password is not correct. If you joined with Google, use the Google button.';
    case 'auth/email-already-in-use':
      return 'This email already has an account. Log in instead, or reset the password.';
    case 'auth/invalid-email':
      return 'Enter a valid email address.';
    case 'auth/weak-password':
    case 'auth/password-does-not-meet-requirements':
      return 'Choose a stronger password.';
    case 'auth/user-disabled':
      return 'This account is blocked. Please contact us.';
    case 'auth/too-many-requests':
      return 'Too many tries. Please wait a few minutes and try again.';
    case 'auth/network-request-failed':
      return 'No connection. Check your internet and try again.';
  }
  if (code.startsWith('auth/')) {
    console.error('Firebase login:', code);
    return 'Login with email or Google is not working right now. You can still order without an account.';
  }
  return err instanceof Error ? err.message : 'Something went wrong. Please try again.';
}
