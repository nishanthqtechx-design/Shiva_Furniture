const assert = require("node:assert/strict");
const test = require("node:test");
const { requireApiAuthentication } = require("../src/middleware/auth");

function runApiAuthentication(method, originalUrl) {
  const result = { nextCalled: false, statusCode: null, body: null };
  const response = {
    status(code) {
      result.statusCode = code;
      return this;
    },
    json(body) {
      result.body = body;
      return this;
    },
  };

  requireApiAuthentication(
    { method, originalUrl, get: () => "" },
    response,
    () => {
      result.nextCalled = true;
    },
  );
  return result;
}

test("public product details allow numeric IDs and URL slugs without authentication", () => {
  for (const identifier of ["47", "traditional-wooden-rocking-chair"]) {
    const result = runApiAuthentication("GET", `/api/products/public/${identifier}`);
    assert.equal(result.nextCalled, true);
    assert.equal(result.statusCode, null);
  }
});

test("public product details allow query strings but protect other methods", () => {
  const publicGet = runApiAuthentication(
    "GET",
    "/api/products/public/traditional-wooden-rocking-chair?source=category",
  );
  assert.equal(publicGet.nextCalled, true);

  const protectedPost = runApiAuthentication(
    "POST",
    "/api/products/public/traditional-wooden-rocking-chair",
  );
  assert.equal(protectedPost.nextCalled, false);
  assert.equal(protectedPost.statusCode, 401);
});
