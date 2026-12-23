const express = require("express");
const { requireAuthentication, requireAdmin } = require("../middleware/auth");

function createCategoryRouter(controller) {
  const router = express.Router();
  router.get("/", controller.handler0);
  router.get("/latest-code", requireAuthentication, requireAdmin, controller.handler4);
  router.post("/", requireAuthentication, requireAdmin, controller.handler1);
  router.put("/:catId", requireAuthentication, requireAdmin, controller.handler2);
  router.delete("/:catId", requireAuthentication, requireAdmin, controller.handler3);
  return router;
}

module.exports = createCategoryRouter;
