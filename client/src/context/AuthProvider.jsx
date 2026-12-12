
import {
  useState,
  useEffect,
  useMemo,
} from "react";

import AuthContext from "./AuthContext";

import { supabase } from "../lib/supabase";

import {
  signOut as authSignOut,
} from "../services/auth";

const RECOVERY_KEY = "whip-recovery-user";

function readRecoveryUser() {
  try {
    return sessionStorage.getItem(RECOVERY_KEY);
  } catch {
    return null;
  }
}

function storeRecoveryUser(userId) {
  try {
    if (userId) {
      sessionStorage.setItem(RECOVERY_KEY, userId);
    } else {
      sessionStorage.removeItem(RECOVERY_KEY);
    }
  } catch {
    // Recovery state remains available in memory.
  }
}

function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const [recoveryUserId, setRecoveryUserId] =
    useState(readRecoveryUser);

  useEffect(() => {
    let active = true;
    let currentRecoveryUser = readRecoveryUser();

    function updateRecovery(userId) {
      currentRecoveryUser = userId;

      storeRecoveryUser(userId);
      setRecoveryUserId(userId);
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (event, nextSession) => {
        if (!active) return;

        const nextUserId =
          nextSession?.user?.id ?? null;

        if (
          event === "PASSWORD_RECOVERY" &&
          nextUserId
        ) {
          updateRecovery(nextUserId);
        } else if (
          event === "SIGNED_OUT" ||
          !nextUserId ||
          (
            currentRecoveryUser &&
            currentRecoveryUser !== nextUserId
          )
        ) {
          updateRecovery(null);
        }

        setSession(nextSession);
        setIsLoading(false);
      }
    );

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const value = useMemo(
    () => ({
      session,

      user: session?.user ?? null,

      isAuthenticated: Boolean(session),

      isLoading,

      isPasswordRecovery: Boolean(
        session?.user?.id &&
        session.user.id === recoveryUserId
      ),

      signOut: authSignOut,
    }),
    [session, isLoading, recoveryUserId]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export default AuthProvider;
