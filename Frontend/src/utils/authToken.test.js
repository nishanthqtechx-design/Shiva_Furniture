import test from "node:test";
import assert from "node:assert/strict";
import { normalizeAuthToken } from "./authToken.js";

test("normalizes bearer tokens before storage and requests", () => {
  assert.equal(normalizeAuthToken("  eyJhbGciOi...  "), "eyJhbGciOi...");
  assert.equal(normalizeAuthToken("Bearer eyJhbGciOi..."), "eyJhbGciOi...");
  assert.equal(normalizeAuthToken("   "), "");
  assert.equal(normalizeAuthToken(null), "");
});
