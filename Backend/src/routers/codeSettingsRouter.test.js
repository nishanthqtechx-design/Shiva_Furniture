const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const jwt = require("jsonwebtoken");
const createCodeSettingsRouter = require("./codeSettingsRouter");
const { createCodeSettingsController } = require("../controllers/codeSettingsController");

const settings = {
  shopPrefix: "SH",
  separator: "-",
  codes: {
    product: { prefix: "DR", digits: 3 },
    tackOrder: { prefix: "OR", digits: 3 },
    billing: { prefix: "BL", digits: 3 },
    customer: { prefix: "CU", digits: 3 },
    category: { prefix: "CA", digits: 3 },
    fabric: { prefix: "FB", digits: 3 },
  },
};

test("code settings routes require an admin and validate saved settings", async (t) => {
  const secret = "code-settings-router-test-secret";
  const previousSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = secret;
  let saved;
  const app = express();
  app.use(express.json());
  app.use("/api", createCodeSettingsRouter(createCodeSettingsController({
    async getSettings() {
      return settings;
    },
    async updateSettings(value) {
      saved = value;
      return value;
    },
  })));
  app.use((error, request, response, next) => {
    response.status(500).json({ message: error.message });
  });
  const server = app.listen(0);
  t.after(async () => {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  });
  await new Promise((resolve) => server.once("listening", resolve));
  const url = `http://127.0.0.1:${server.address().port}/api/code-settings`;

  assert.equal((await fetch(url)).status, 401);
  const staffToken = jwt.sign({ role: "staff", user_id: "staff-user" }, secret);
  assert.equal((await fetch(url, {
    headers: { authorization: `Bearer ${staffToken}` },
  })).status, 403);

  const adminToken = jwt.sign({ role: "admin", user_id: "admin-user" }, secret);
  const headers = {
    authorization: `Bearer ${adminToken}`,
    "content-type": "application/json",
  };
  const read = await fetch(url, { headers });
  assert.equal(read.status, 200);
  assert.deepEqual(await read.json(), settings);

  const invalid = await fetch(url, {
    method: "PUT",
    headers,
    body: JSON.stringify({
      ...settings,
      codes: { ...settings.codes, product: { prefix: "DR", digits: 9 } },
    }),
  });
  assert.equal(invalid.status, 400);

  const response = await fetch(url, {
    method: "PUT",
    headers,
    body: JSON.stringify(settings),
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), settings);
  assert.deepEqual(saved, settings);
});
