const express = require("express");
const { requireAuthentication, requireAdmin } = require("../middleware/auth");

function createStoreTaxSettingsRouter(controller) {
  const router = express.Router();
  router.get("/gst/public", controller.handler0);
  router.use(requireAuthentication, requireAdmin);
  router.get("/gst", controller.handler1);
  router.put("/gst", controller.handler2);
  return router;
}

module.exports = createStoreTaxSettingsRouter;
