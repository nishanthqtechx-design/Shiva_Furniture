const express = require("express");
const { requireAuthentication, requireAdmin } = require("../middleware/auth");

function createDashboardRouter(controller) {
  const router = express.Router();
  router.use(requireAuthentication, requireAdmin);
  router.get("/", controller.handler0);
  return router;
}

module.exports = createDashboardRouter;
