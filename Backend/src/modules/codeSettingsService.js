const CODE_TYPE_KEYS = ["product", "order", "billing", "customer", "category", "fabric"];

function createCodeSettingsService(pool) {
  return {
    async getSettings() {
      const [rows] = await pool.execute(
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

      if (!codes || typeof codes !== "object") {
        throw new Error("Saved code settings are invalid.");
      }

      const normalizedCodes = {
        ...codes,
        order: codes.order || codes.tackOrder,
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
