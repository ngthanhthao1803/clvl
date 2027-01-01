import { signInWithPopup, signOut } from "firebase/auth";
import { firebaseAuth, firebaseConfigError, googleProvider } from "./firebase";
import { api } from "./api";
import { useAuthStore } from "@/stores/auth-store";

let googleSignInInFlight = false;

export function isGoogleSignInInProgress() {
  return googleSignInInFlight;
}

export async function signInWithGoogle() {
  if (firebaseConfigError) {
    throw new Error(
      `${firebaseConfigError}. Update apps/web/.env.local and restart the web dev server.`,
    );
  }

  googleSignInInFlight = true;
  try {
    const result = await signInWithPopup(firebaseAuth, googleProvider);
    const idToken = await result.user.getIdToken();

    try {
      const response = await api.post("/auth/firebase", { idToken });
      const token = response.data.data.token as string;
      const user = response.data.data.user as {
        id: string;
        firebaseUid?: string;
        name: string;
        avatar?: string;
        email?: string;
        phone?: string;
        skillLevel?: string;
        district?: string;
        city?: string;
        role?: string;
        isActive?: boolean;
      };

      if (typeof window !== "undefined") {
        localStorage.setItem("clvl-jwt", token);
      }

      return {
        firebaseUser: result.user,
        token,
        user,
      };
    } catch (err) {
      // Clear Firebase client session when backend rejects login (e.g. 403/401/409)
      // so AuthBootstrap does not repeatedly retry or overwrite email/password sessions
      await signOut(firebaseAuth).catch(() => {});
      throw err;
    }
  } finally {
    googleSignInInFlight = false;
  }
}

export async function signOutSession() {
  try {
    if (firebaseAuth) {
      await signOut(firebaseAuth);
    }
  } catch {}
  if (typeof window !== "undefined") {
    localStorage.removeItem("clvl-jwt");
  }
  useAuthStore.getState().clearSession();
  window.location.href = "/";
}
