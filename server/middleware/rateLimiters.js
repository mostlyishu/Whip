
const { rateLimit } = require("express-rate-limit");

const RATE_LIMITS = require("../config/rateLimits");

function handleRateLimit(req, res) {
  res.setHeader("Cache-Control", "no-store");

  return res.status(429).json({
    success: false,

    code: "RATE_LIMITED",

    message:
      "Too many requests. Please try again shortly.",
  });
}

function createLimiter({
  limit,
  perUser = false,
}) {
  return rateLimit({
    windowMs: RATE_LIMITS.windowMs,

    limit,

    standardHeaders: "draft-7",

    legacyHeaders: false,

    handler: handleRateLimit,

    passOnStoreError: false,

    ...(perUser
      ? {
          keyGenerator: (req) => {
            if (!req.user?.id) {
              throw new Error(
                "AUTHENTICATION_REQUIRED"
              );
            }

            return req.user.id;
          },
        }
      : {}),
  });
}

const globalLimiter = createLimiter({
  limit: RATE_LIMITS.global,
});

const conversationReadLimiter =
  createLimiter({
    limit: RATE_LIMITS.conversationRead,
    perUser: true,
  });

const conversationWriteLimiter =
  createLimiter({
    limit: RATE_LIMITS.conversationWrite,
    perUser: true,
  });

const generationLimiter = createLimiter({
  limit: RATE_LIMITS.generation,
  perUser: true,
});

module.exports = {
  createLimiter,

  globalLimiter,

  conversationReadLimiter,

  conversationWriteLimiter,

  generationLimiter,
};
