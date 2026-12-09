
const supabase = require("../lib/supabase");

async function requireAuth(req, res, next) {
  const authorization = req.headers.authorization;

  if (!authorization) {
    return res.status(401).json({
      success: false,
      message: "Authentication is required.",
    });
  }

  const match = authorization.match(
    /^Bearer\s+(\S+)$/i
  );

  if (!match) {
    return res.status(401).json({
      success: false,
      message: "Invalid authorization header.",
    });
  }

  const token = match[1];

  try {
    const { data, error } =
      await supabase.auth.getUser(token);

    if (error && (!error.status || error.status >= 500)) {
      return res.status(503).json({
        success: false,
        message: "Authentication service is unavailable.",
      });
    }

    if (error || !data?.user) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired session.",
      });
    }

    req.user = {
      id: data.user.id,
      email: data.user.email,
    };

    next();
  } catch (error) {
    console.error(
      "Authentication service error:",
      error.name
    );

    return res.status(503).json({
      success: false,
      message: "Authentication service is unavailable.",
    });
  }
}

module.exports = requireAuth;
