import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { readPublicContentCache, writePublicContentCache } from "./publicContentCache.js";

afterEach(() => {
  delete globalThis.window;
});

test("public content cache stores and reads validated data", () => {
  const values = new Map();
  globalThis.window = {
    localStorage: {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
      removeItem: (key) => values.delete(key),
    },
  };

  writePublicContentCache("categories", [{ name: "Living Room Furniture" }]);

  assert.deepEqual(
    readPublicContentCache("categories", Array.isArray),
    [{ name: "Living Room Furniture" }],
  );
});

test("public content cache removes invalid stored data", () => {
  const values = new Map([["shiva:public-content:hero", "{invalid json"]]);
  globalThis.window = {
    localStorage: {
      getItem: (key) => values.get(key) ?? null,
      removeItem: (key) => values.delete(key),
    },
  };
  const originalWarn = console.warn;
  console.warn = () => {};

  try {
    assert.equal(readPublicContentCache("hero", Array.isArray), null);
    assert.equal(values.has("shiva:public-content:hero"), false);
  } finally {
    console.warn = originalWarn;
  }
});
