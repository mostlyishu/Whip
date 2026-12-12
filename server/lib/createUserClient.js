
const { createClient } = require("@supabase/supabase-js");

function createUserClient(accessToken) {
  if (!accessToken) {
    throw new Error("Access token is required.");
  }

  return createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_PUBLISHABLE_KEY,
    {
      global: {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },

      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    }
  );
}

module.exports = createUserClient;
