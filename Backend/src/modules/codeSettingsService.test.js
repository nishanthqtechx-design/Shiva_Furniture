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

test("generateNextCode applies configured furniture prefix and number length", async () => {
  const settings = createCodeSettingsService({
    async execute(query) {
      if (query.includes("shop_prefix")) {
        return [[{
          shop_prefix: "SH",
          separator_value: "-",
          codes_json: JSON.stringify({
            product: { prefix: "FR", digits: 3 },
            order: { prefix: "OR", digits: 4 },
            billing: { prefix: "IN", digits: 3 },
            customer: { prefix: "CU", digits: 3 },
            category: { prefix: "CA", digits: 3 },
            fabric: { prefix: "MT", digits: 3 },
          }),
        }]];
      }
      if (query.includes("MAX(CAST")) return [[{ lastSequence: 6 }]];
      if (query.includes("SELECT id FROM `products`")) return [[]];
      throw new Error(`Unexpected query: ${query}`);
    },
  });

  assert.equal(await settings.generateNextCode("product"), "SH-FR-007");
});

test("generateNextCode supports configured content and promotion records", async () => {
  const targets = [
    ["combo", "combos", "combo_code", "CO"],
    ["coupon", "coupons", "code", "CP"],
    ["heroBanner", "banners", "banner_code", "HB"],
    ["video", "youtube_videos", "video_code", "VD"],
    ["review", "reviews", "review_code", "RV"],
    ["topHeaderTag", "offers", "header_tag_code", "HT"],
    ["offer", "offers", "offer_code", "OF"],
  ];
  const queries = [];
  const settings = createCodeSettingsService({
    async execute(query) {
      queries.push(query);
      if (query.includes("shop_prefix")) {
        return [[{
          shop_prefix: "SH",
          separator_value: "-",
          codes_json: JSON.stringify({
            product: { prefix: "FR", digits: 3 },
            order: { prefix: "OR", digits: 3 },
            billing: { prefix: "BL", digits: 3 },
            customer: { prefix: "CU", digits: 3 },
            category: { prefix: "CA", digits: 3 },
            fabric: { prefix: "FB", digits: 3 },
          }),
        }]];
      }
      if (query.includes("MAX(CAST")) return [[{ lastSequence: 0 }]];
      if (query.includes("SELECT id FROM")) return [[]];
      throw new Error(`Unexpected query: ${query}`);
    },
  });

  for (const [target, table, column, prefix] of targets) {
    assert.equal(await settings.generateNextCode(target), `SH-${prefix}-001`);
    assert.ok(queries.some((query) => query.includes(`FROM \`${table}\``) && query.includes(`\`${column}\``)));
  }
});
