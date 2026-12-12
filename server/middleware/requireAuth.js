const supabase = require("../lib/supabase");

const createRequireAuth = require(
  "./createRequireAuth"
);

module.exports = createRequireAuth(supabase);