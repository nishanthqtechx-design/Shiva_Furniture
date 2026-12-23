const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createCodeSettingsService } = require("./codeSettingsService");

test("getSettings maps legacy tackOrder settings to order", async () => {
  const settings = createCodeSettingsService({
    async execute() {
      return [[{
        shop_prefix: "SH",
        separator_value: "-",
        codes_json: JSON.stringify({
          product: { prefix: "PR", digits: 3 },
          tackOrder: { prefix: "OR", digits: 4 },
          billing: { prefix: "IN", digits: 3 },
          customer: { prefix: "CU", digits: 3 },
          category: { prefix: "CA", digits: 3 },
          fabric: { prefix: "MT", digits: 3 },
        }),
      }]];
    },
  });

  const result = await settings.getSettings();

  assert.deepEqual(result.codes.order, { prefix: "OR", digits: 4 });
  assert.equal(Object.hasOwn(result.codes, "tackOrder"), false);
});

test("updateSettings persists the canonical order key", async () => {
  let savedCodes;
  const settings = createCodeSettingsService({
    async execute(_query, parameters) {
      savedCodes = JSON.parse(parameters[2]);
      return [{}];
    },
  });
  const payload = {
    shopPrefix: "SH",
    separator: "-",
    codes: {
      product: { prefix: "PR", digits: 3 },
      order: { prefix: "OR", digits: 4 },
      billing: { prefix: "IN", digits: 3 },
      customer: { prefix: "CU", digits: 3 },
      category: { prefix: "CA", digits: 3 },
      fabric: { prefix: "MT", digits: 3 },
    },
  };

  await settings.updateSettings(payload);

  assert.deepEqual(savedCodes.order, { prefix: "OR", digits: 4 });
  assert.equal(Object.hasOwn(savedCodes, "tackOrder"), false);
});
