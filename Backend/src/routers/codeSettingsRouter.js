const express = require("express");
const { requireAuthentication, requireAdmin } = require("../middleware/auth");

function createCodeSettingsRouter(controller) {
  const router = express.Router();
  router.use(requireAuthentication, requireAdmin);
  router.get("/code-settings", controller.handler0);
  router.put("/code-settings", controller.handler1);
  return router;
}

module.exports = createCodeSettingsRouter;
