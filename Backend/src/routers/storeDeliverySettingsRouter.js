const express = require("express");
const { requireAuthentication, requireAdmin } = require("../middleware/auth");

function createStoreDeliverySettingsRouter(controller) {
  const router = express.Router();
  router.get("/delivery/public", controller.handler0);
  router.get("/delivery", requireAuthentication, requireAdmin, controller.handler1);
  router.put("/delivery", requireAuthentication, requireAdmin, controller.handler2);
  return router;
}

module.exports = createStoreDeliverySettingsRouter;
