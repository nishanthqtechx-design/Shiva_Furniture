const express = require("express");
const { requireAuthentication, requireAdmin } = require("../middleware/auth");

const CODE_TYPE_KEYS = ["product", "tackOrder", "billing", "customer", "category", "fabric"];
const ALLOWED_SEPARATORS = new Set(["-", "_", "/"]);

function badRequest(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

function validateSettings(body) {
  const shopPrefix = typeof body?.shopPrefix === "string" ? body.shopPrefix.trim().toUpperCase() : "";
  if (!shopPrefix || shopPrefix.length > 10) {
    throw badRequest("shopPrefix must be between 1 and 10 characters.");
  }
  if (!ALLOWED_SEPARATORS.has(body?.separator)) {
    throw badRequest("separator must be -, _, or /.");
  }
  if (!body.codes || typeof body.codes !== "object" || Array.isArray(body.codes)) {
    throw badRequest("codes must contain a configuration for every record type.");
  }

  const codes = Object.fromEntries(CODE_TYPE_KEYS.map((key) => {
    const config = body.codes[key];
    const prefix = typeof config?.prefix === "string" ? config.prefix.trim().toUpperCase() : "";
    const digits = Number(config?.digits);
    if (!prefix || prefix.length > 12) {
      throw badRequest(`${key} prefix must be between 1 and 12 characters.`);
    }
    if (!Number.isInteger(digits) || digits < 1 || digits > 8) {
      throw badRequest(`${key} digits must be an integer between 1 and 8.`);
    }
    return [key, { prefix, digits }];
  }));

  return { shopPrefix, separator: body.separator, codes };
}

function createCodeSettingsRouter(settingsService) {
  const router = express.Router();
  router.use(requireAuthentication, requireAdmin);

  router.get("/code-settings", async (request, response, next) => {
    try {
      return response.json(await settingsService.getSettings());
    } catch (error) {
      return next(error);
    }
  });

  router.put("/code-settings", async (request, response, next) => {
    try {
      const settings = validateSettings(request.body);
      return response.json(await settingsService.updateSettings(settings));
    } catch (error) {
      if (error.status === 400) return response.status(400).json({ message: error.message });
      return next(error);
    }
  });

  return router;
}

module.exports = createCodeSettingsRouter;
