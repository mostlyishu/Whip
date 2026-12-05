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

function AuthProvider({ children }) {
  const [session, setSession] = useState(null);

  const [isLoading, setIsLoading] =
    useState(true);

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        setSession(nextSession);
        setIsLoading(false);
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const value = useMemo(
    () => ({
      session,
      user: session?.user ?? null,
      isAuthenticated: Boolean(session),
      isLoading,
      signOut: authSignOut,
    }),
    [session, isLoading]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export default AuthProvider;