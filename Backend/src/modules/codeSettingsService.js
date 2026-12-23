const DEFAULT_CODES = {
  product: { prefix: "FR", digits: 3 },
  combo: { prefix: "CO", digits: 3 },
  order: { prefix: "OR", digits: 3 },
  billing: { prefix: "BL", digits: 3 },
  customer: { prefix: "CU", digits: 3 },
  category: { prefix: "CA", digits: 3 },
  fabric: { prefix: "FB", digits: 3 },
  coupon: { prefix: "CP", digits: 3 },
  heroBanner: { prefix: "HB", digits: 3 },
  video: { prefix: "VD", digits: 3 },
  review: { prefix: "RV", digits: 3 },
  topHeaderTag: { prefix: "HT", digits: 3 },
  offer: { prefix: "OF", digits: 3 },
};
const CODE_TYPE_KEYS = Object.keys(DEFAULT_CODES);
const CODE_TARGETS = {
  product: { codeType: "product", table: "products", column: "product_code" },
  combo: { codeType: "combo", table: "combos", column: "combo_code" },
  category: { codeType: "category", table: "categories", column: "cat_id" },
  dealer: { codeType: "customer", table: "dealers", column: "dealer_code" },
  coupon: { codeType: "coupon", table: "coupons", column: "code" },
  heroBanner: { codeType: "heroBanner", table: "banners", column: "banner_code" },
  video: { codeType: "video", table: "youtube_videos", column: "video_code" },
  review: { codeType: "review", table: "reviews", column: "review_code" },
  topHeaderTag: { codeType: "topHeaderTag", table: "offers", column: "header_tag_code" },
  offer: { codeType: "offer", table: "offers", column: "offer_code" },
};

function formatRecordCode(settings, type, sequence) {
  const config = settings.codes[type];
  return [
    settings.shopPrefix,
    config.prefix,
    String(sequence).padStart(config.digits, "0"),
  ].join(settings.separator);
}

function createCodeSettingsService(pool) {
  return {
    async getSettings(executor = pool) {
      const [rows] = await executor.execute(
        "SELECT shop_prefix, code_separator AS separator_value, codes_json FROM code_settings WHERE id = 1",
      );
      if (!rows[0]) throw new Error("Code settings are not initialized.");

      let codes;
      try {
        codes = typeof rows[0].codes_json === "string"
          ? JSON.parse(rows[0].codes_json)
          : rows[0].codes_json;
      } catch {
        throw new Error("Saved code settings are invalid.");
      }

      if (!codes || typeof codes !== "object" || Array.isArray(codes)) {
        throw new Error("Saved code settings are invalid.");
      }

      const normalizedCodes = {
        ...DEFAULT_CODES,
        ...codes,
        order: codes.order || codes.tackOrder || DEFAULT_CODES.order,
      };

      if (CODE_TYPE_KEYS.some((key) => (
        !normalizedCodes[key] ||
        typeof normalizedCodes[key].prefix !== "string" ||
        !Number.isInteger(Number(normalizedCodes[key].digits))
      ))) {
        throw new Error("Saved code settings are invalid.");
      }

      return {
        shopPrefix: rows[0].shop_prefix,
        separator: rows[0].separator_value,
        codes: Object.fromEntries(CODE_TYPE_KEYS.map((key) => [
          key,
          { prefix: normalizedCodes[key].prefix, digits: Number(normalizedCodes[key].digits) },
        ])),
      };
    },

    async formatCode(type, sequence, executor = pool) {
      return formatRecordCode(await this.getSettings(executor), type, sequence);
    },

    async generateNextCode(target, executor = pool) {
      const targetConfig = CODE_TARGETS[target];
      if (!targetConfig) throw new Error(`Unsupported code generation target: ${target}`);

      const settings = await this.getSettings(executor);
      const { codeType, table, column } = targetConfig;
      const config = settings.codes[codeType];
      const base = `${settings.shopPrefix}${settings.separator}${config.prefix}${settings.separator}`;
      const [rows] = await executor.execute(
        `SELECT COALESCE(MAX(CAST(SUBSTRING(\`${column}\`, CHAR_LENGTH(?) + 1) AS UNSIGNED)), 0) AS lastSequence
         FROM \`${table}\`
         WHERE LEFT(\`${column}\`, CHAR_LENGTH(?)) = ?`,
        [base, base, base],
      );
      let sequence = Number(rows[0]?.lastSequence || 0) + 1;

      for (let attempt = 0; attempt < 10000; attempt += 1) {
        const code = formatRecordCode(settings, codeType, sequence);
        const [matches] = await executor.execute(
          `SELECT id FROM \`${table}\` WHERE \`${column}\` = ? LIMIT 1`,
          [code],
        );
        if (!matches.length) return code;
        sequence += 1;
      }

      throw new Error(`Could not generate an available ${target} code.`);
    },

    async updateSettings(settings) {
      const codesJson = JSON.stringify(settings.codes);
      await pool.execute(
        `INSERT INTO code_settings (id, shop_prefix, code_separator, codes_json) VALUES (1, ?, ?, ?)
         ON DUPLICATE KEY UPDATE shop_prefix = VALUES(shop_prefix), code_separator = VALUES(code_separator),
         codes_json = VALUES(codes_json)`,
        [settings.shopPrefix, settings.separator, codesJson],
      );
      return settings;
    },
  };
}

module.exports = { createCodeSettingsService };
