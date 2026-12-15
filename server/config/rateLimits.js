const RATE_LIMITS = {
  windowMs: 60 * 1000,

  global: 300,

  conversationRead: 120,

  conversationWrite: 30,

  generation: 10,
};

module.exports = RATE_LIMITS;