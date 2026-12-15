
const test = require("node:test");

const assert = require("node:assert/strict");

const express = require("express");

const {
  createLimiter,
} = require("./rateLimiters");

async function withServer(app, callback) {
  const server = app.listen(
    0,
    "127.0.0.1"
  );

  try {
    await new Promise((resolve, reject) => {
      if (server.listening) {
        resolve();
        return;
      }

      server.once("listening", resolve);
      server.once("error", reject);
    });

    const { port } = server.address();

    await callback(
      `http://127.0.0.1:${port}`
    );
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => {
        if (error) {
          reject(error);
        } else {
          resolve();
        }
      });
    });
  }
}

function createTestApp({
  limit = 2,
  perUser = false,
} = {}) {
  const app = express();

  // Simulated authentication for tests only.
  app.use((req, res, next) => {
    req.user = {
      id:
        req.get("X-Test-User") ||
        "test-user-a",
    };

    next();
  });

  const limiter = createLimiter({
    limit,
    perUser,
  });

  app.get("/test", limiter, (req, res) => {
    res.json({
      success: true,
    });
  });

  app.get("/other", limiter, (req, res) => {
    res.json({
      success: true,
    });
  });

  return app;
}

test("allows requests within the limit", async () => {
  const app = createTestApp();

  await withServer(app, async (url) => {
    const first = await fetch(`${url}/test`);
    const second = await fetch(`${url}/test`);

    assert.equal(first.status, 200);
    assert.equal(second.status, 200);
  });
});

test("rejects excessive requests with 429", async () => {
  const app = createTestApp({ limit: 1 });

  await withServer(app, async (url) => {
    await fetch(`${url}/test`);

    const response = await fetch(
      `${url}/test`
    );

    assert.equal(response.status, 429);
  });
});

test("returns Whip's standardized error", async () => {
  const app = createTestApp({ limit: 1 });

  await withServer(app, async (url) => {
    await fetch(`${url}/test`);

    const response = await fetch(
      `${url}/test`
    );

    const body = await response.json();

    assert.equal(body.success, false);
    assert.equal(body.code, "RATE_LIMITED");
  });
});

test("includes standard rate limit headers", async () => {
  const app = createTestApp();

  await withServer(app, async (url) => {
    const response = await fetch(
      `${url}/test`
    );

    assert.ok(
      response.headers.get("ratelimit")
    );

    assert.ok(
      response.headers.get("ratelimit-policy")
    );
  });
});

test("includes retry guidance on rejection", async () => {
  const app = createTestApp({ limit: 1 });

  await withServer(app, async (url) => {
    await fetch(`${url}/test`);

    const response = await fetch(
      `${url}/test`
    );

    assert.ok(
      Number(
        response.headers.get("retry-after")
      ) > 0
    );
  });
});

test("maintains separate quotas for users", async () => {
  const app = createTestApp({
    limit: 1,
    perUser: true,
  });

  await withServer(app, async (url) => {
    const request = (userId) =>
      fetch(`${url}/test`, {
        headers: {
          "X-Test-User": userId,
        },
      });

    assert.equal(
      (await request("user-a")).status,
      200
    );

    assert.equal(
      (await request("user-a")).status,
      429
    );

    assert.equal(
      (await request("user-b")).status,
      200
    );
  });
});

test("shares quotas across protected endpoints", async () => {
  const app = createTestApp({
    limit: 1,
    perUser: true,
  });

  await withServer(app, async (url) => {
    const first = await fetch(
      `${url}/test`
    );

    const second = await fetch(
      `${url}/other`
    );

    assert.equal(first.status, 200);
    assert.equal(second.status, 429);
  });
});

test("does not cache rate limit errors", async () => {
  const app = createTestApp({ limit: 1 });

  await withServer(app, async (url) => {
    await fetch(`${url}/test`);

    const response = await fetch(
      `${url}/test`
    );

    assert.equal(
      response.headers.get("cache-control"),
      "no-store"
    );
  });
});
