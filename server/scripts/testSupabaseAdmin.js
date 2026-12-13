
require("dotenv").config();

const supabaseAdmin = require(
  "../lib/supabaseAdmin"
);

async function testConnection() {
  try {
    const { error } = await supabaseAdmin
      .from("messages")
      .select("id")
      .limit(1);

    if (error) {
      throw error;
    }

    console.log(
      "Privileged Supabase connection successful."
    );
  } catch (error) {
    console.error(
      "Connection failed:",
      error.code || error.name || "UNKNOWN_ERROR"
    );

    process.exitCode = 1;
  }
}

testConnection();
