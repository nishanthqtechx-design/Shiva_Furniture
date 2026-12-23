const test = require("node:test");
const assert = require("node:assert/strict");
const { createCodeSettingsService } = require("./codeSettingsService");

test("reads code settings with numeric sequence lengths", async () => {
  const service = createCodeSettingsService({
    async execute() {
      return [[{
        shop_prefix: "SH",
        separator_value: "-",
        codes_json: JSON.stringify({
          product: { prefix: "DR", digits: 4 },
          tackOrder: { prefix: "OR", digits: 3 },
          billing: { prefix: "BL", digits: 3 },
          customer: { prefix: "CU", digits: 3 },
          category: { prefix: "CA", digits: 3 },
          fabric: { prefix: "FB", digits: 3 },
        }),
      }], []];
    },
  });

  const settings = await service.getSettings();
  assert.equal(settings.shopPrefix, "SH");
  assert.equal(settings.codes.product.digits, 4);
});

test("persists settings and returns the saved values", async () => {
  let executed;
  const service = createCodeSettingsService({
    async execute(sql, params) {
      executed = { sql, params };
      return [{ affectedRows: 1 }, []];
    },
  });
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

  assert.deepEqual(await service.updateSettings(settings), settings);
  assert.match(executed.sql, /INSERT INTO code_settings/);
  assert.deepEqual(executed.params, ["SH", "-", JSON.stringify(settings.codes)]);
});

test("reports invalid stored code settings", async () => {
  const service = createCodeSettingsService({
    async execute() {
      return [[{ shop_prefix: "SH", separator: "-", codes_json: "{" }], []];
    },
  });

  await assert.rejects(service.getSettings, /Saved code settings are invalid/);
});
