import { supabase } from "../lib/supabase";

export async function signUp({
  displayName,
  email,
  password,
}) {
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,

    options: {
      data: {
        display_name: displayName.trim(),
      },

      emailRedirectTo:
  `${window.location.origin}/verify-email`,
    },
  });

  if (error) {
    throw error;
  }

  return data;
}

export async function signIn({ email, password }) {
  const { data, error } =
    await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

  if (error) {
    throw error;
  }

  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();

  if (error) {
    throw error;
  }
}

export async function getSession() {
  const { data, error } =
    await supabase.auth.getSession();

  if (error) {
    throw error;
  }

  return data.session;
}
export async function signInWithGoogle() {
  const { data, error } =
    await supabase.auth.signInWithOAuth({
      provider: "google",

      options: {
        redirectTo:
          `${window.location.origin}/auth/callback`,

        queryParams: {
          prompt: "select_account",
        },
      },
    });

  if (error) {
    throw error;
  }

  return data;
}
export async function requestPasswordReset(email) {
  const { error } =
    await supabase.auth.resetPasswordForEmail(
      email.trim(),
      {
        redirectTo:
          `${window.location.origin}/reset-password`,
      }
    );

  if (error) {
    throw error;
  }
}

export async function updatePassword(password) {
  const { data, error } =
    await supabase.auth.updateUser({
      password,
    });

  if (error) {
    throw error;
  }

  return data;
}

export async function resendVerification(email) {
  const { error } = await supabase.auth.resend({
    type: "signup",
    email: email.trim(),

    options: {
      emailRedirectTo:
        `${window.location.origin}/verify-email`,
    },
  });

  if (error) {
    throw error;
  }
}