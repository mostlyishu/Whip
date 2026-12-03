require("dotenv").config();

const supabase = require("../lib/supabase");

async function testConnection() {
  try {
    const { data, error } =
      await supabase.auth.getUser(
        "invalid-test-token"
      );

    if (data?.user) {
      throw new Error(
        "Unexpected authenticated user."
      );
    }

    if (error?.status === 401 ||
        error?.status === 403) {
      console.log(
        "Supabase Auth endpoint is reachable."
      );

      return;
    }

    throw error || new Error(
      "Unexpected Supabase response."
    );
  } catch (error) {
    console.error(
      "Supabase connection test failed:",
      error.message
    );

    process.exitCode = 1;
  }
}

testConnection();