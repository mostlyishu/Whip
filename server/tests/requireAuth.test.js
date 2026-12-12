
const test = require("node:test");
const assert = require("node:assert/strict");

const createRequireAuth = require(
  "../middleware/createRequireAuth"
);

async function runMiddleware(
  authorization,
  getUser
) {
  const req = {
    headers: { authorization },
  };

  const result = {
    status: 200,
    body: null,
    nextCalled: false,
    headers: {},
    authCalls: 0,
  };

  const res = {
    setHeader(name, value) {
      result.headers[name] = value;
    },

    status(code) {
      result.status = code;
      return this;
    },

    json(body) {
      result.body = body;
      return this;
    },
  };

  const authClient = {
    auth: {
      async getUser(token) {
        result.authCalls++;
        return getUser(token);
      },
    },
  };

  const middleware =
    createRequireAuth(authClient);

  await middleware(req, res, () => {
    result.nextCalled = true;
  });

  return {
    ...result,
    user: req.user,
  };
}

test("rejects missing authorization", async () => {
  const result = await runMiddleware(
    undefined
  );

  assert.equal(result.status, 401);
  assert.equal(result.nextCalled, false);
  assert.equal(result.authCalls, 0);
});

test("rejects malformed authorization", async () => {
  const result = await runMiddleware(
    "Basic invalid-token"
  );

  assert.equal(result.status, 401);
  assert.equal(result.nextCalled, false);
  assert.equal(result.authCalls, 0);
});

test("rejects invalid tokens", async () => {
  const result = await runMiddleware(
    "Bearer invalid-token",
    async () => ({
      data: null,
      error: { status: 401 },
    })
  );

  assert.equal(result.status, 401);
  assert.equal(result.nextCalled, false);
});

test("accepts valid authenticated users", async () => {
  const result = await runMiddleware(
    "Bearer mock-valid-token",
    async (token) => {
      assert.equal(token, "mock-valid-token");

      return {
        data: {
          user: {
            id: "test-user-id",
            email: "test@example.com",
          },
        },
        error: null,
      };
    }
  );

  assert.equal(result.status, 200);
  assert.equal(result.nextCalled, true);

  assert.deepEqual(result.user, {
    id: "test-user-id",
    email: "test@example.com",
  });

  assert.equal(
    result.headers["Cache-Control"],
    "no-store"
  );
});

test("rejects responses without a user", async () => {
  const result = await runMiddleware(
    "Bearer mock-token",
    async () => ({
      data: { user: null },
      error: null,
    })
  );

  assert.equal(result.status, 401);
  assert.equal(result.nextCalled, false);
});

test("handles authentication service failures", async () => {
  const result = await runMiddleware(
    "Bearer mock-token",
    async () => ({
      data: null,
      error: { status: 500 },
    })
  );

  assert.equal(result.status, 503);
  assert.equal(result.nextCalled, false);
});

test("handles authentication rate limits", async () => {
  const result = await runMiddleware(
    "Bearer mock-token",
    async () => ({
      data: null,
      error: { status: 429 },
    })
  );

  assert.equal(result.status, 503);
  assert.equal(result.nextCalled, false);
});

test("handles network exceptions", async () => {
  const result = await runMiddleware(
    "Bearer mock-token",
    async () => {
      throw new Error("Network unavailable");
    }
  );

  assert.equal(result.status, 503);
  assert.equal(result.nextCalled, false);
});
