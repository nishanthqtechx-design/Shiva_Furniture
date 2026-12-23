const assert = require("node:assert/strict");
const test = require("node:test");
const { createCategoryService } = require("./categoryService");
const { createCodeSettingsService } = require("./codeSettingsService");

test("migrateCodesToSettings updates legacy codes without changing database IDs", async () => {
  const categories = [
    { id: 1, cat_id: "CAT001" },
    { id: 2, cat_id: "CAT002" },
    { id: 3, cat_id: "SH-CA-003" },
  ];
  let migrationRecorded = false;
  let commits = 0;
  let rollbacks = 0;

  const connection = {
    async execute(query, parameters = []) {
      if (query.includes("INSERT INTO app_seed_history")) {
        if (migrationRecorded) {
          const error = new Error("Migration already recorded.");
          error.code = "ER_DUP_ENTRY";
          throw error;
        }
        migrationRecorded = true;
        return [{ affectedRows: 1 }];
      }
      if (query.includes("shop_prefix")) {
        return [[{
          shop_prefix: "SH",
          separator_value: "-",
          codes_json: JSON.stringify({ category: { prefix: "CA", digits: 3 } }),
        }]];
      }
      if (query.includes("SELECT id, cat_id FROM categories")) {
        return [[...categories]];
      }
      if (query.includes("MAX(CAST")) {
        const base = parameters[0];
        const lastSequence = categories.reduce((max, category) => {
          if (!category.cat_id.startsWith(base)) return max;
          const suffix = Number(category.cat_id.slice(base.length));
          return Number.isInteger(suffix) ? Math.max(max, suffix) : max;
        }, 0);
        return [[{ lastSequence }]];
      }
      if (query.includes("SELECT id FROM `categories`")) {
        return [categories.filter((category) => category.cat_id === parameters[0])];
      }
      if (query.includes("UPDATE categories SET cat_id")) {
        const category = categories.find((entry) => entry.id === parameters[1]);
        category.cat_id = parameters[0];
        return [{ affectedRows: 1 }];
      }
      throw new Error(`Unexpected query: ${query}`);
    },
    async beginTransaction() {},
    async commit() { commits += 1; },
    async rollback() { rollbacks += 1; },
    release() {},
  };
  const pool = { async getConnection() { return connection; } };
  const categoryService = createCategoryService(pool, createCodeSettingsService(pool));

  await categoryService.migrateCodesToSettings();

  assert.deepEqual(categories, [
    { id: 1, cat_id: "SH-CA-004" },
    { id: 2, cat_id: "SH-CA-005" },
    { id: 3, cat_id: "SH-CA-003" },
  ]);
  assert.equal(commits, 1);
  assert.equal(rollbacks, 0);

  await categoryService.migrateCodesToSettings();
  assert.equal(commits, 1);
  assert.equal(rollbacks, 1);
});
