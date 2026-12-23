const express = require("express");
const { requireAuthentication, requireAdmin } = require("../middleware/auth");

function createProductRouter(controller) {
  const router = express.Router();
  router.get("/rooms", controller.handler0);
  router.get("/", controller.handler1);
  router.get("/latest-code", requireAuthentication, requireAdmin, controller.handler2);
  router.get("/public/:id", controller.handler3);
  router.get("/:id", controller.handler4);
  router.post("/", requireAuthentication, requireAdmin, controller.handler5);
  router.put("/:id", requireAuthentication, requireAdmin, controller.handler6);
  router.delete("/:id", requireAuthentication, requireAdmin, controller.handler7);
  return router;
}

module.exports = createProductRouter;
