
function createRequireAuth(authClient) {
  return async function requireAuth(req, res, next) {
    const authorization = req.headers.authorization;

    res.setHeader("Cache-Control", "no-store");

    if (!authorization) {
      return res.status(401).json({
        success: false,
        message: "Authentication is required.",
      });
    }

    const match =
      typeof authorization === "string"
        ? authorization.match(/^Bearer\s+(\S+)$/i)
        : null;

    if (!match) {
      return res.status(401).json({
        success: false,
        message: "Invalid authorization header.",
      });
    }

    const token = match[1];

    let data;
    let error;

    try {
      ({ data, error } =
        await authClient.auth.getUser(token));
    } catch {
      return res.status(503).json({
        success: false,
        message:
          "Authentication service is unavailable.",
      });
    }

    if (
      error &&
      (!error.status ||
        error.status === 429 ||
        error.status >= 500)
    ) {
      return res.status(503).json({
        success: false,
        message:
          "Authentication service is unavailable.",
      });
    }

    if (error || !data?.user?.id) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired session.",
      });
    }

    req.user = {
  id: data.user.id,
  email: data.user.email,
};

req.accessToken = token;

next();
  };
}

module.exports = createRequireAuth;
