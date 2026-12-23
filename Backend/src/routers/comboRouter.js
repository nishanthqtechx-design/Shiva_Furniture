const express = require("express");
const { requireAuthentication, requireAdmin } = require("../middleware/auth");

function createComboRouter(controller) {
  const router = express.Router();
  router.get("/", controller.handler0);
  router.get("/latest-code", requireAuthentication, requireAdmin, controller.handler1);
  router.get("/:id", controller.handler2);
  router.post("/", requireAuthentication, requireAdmin, controller.handler3);
  router.put("/:id", requireAuthentication, requireAdmin, controller.handler4);
  router.delete("/:id", requireAuthentication, requireAdmin, controller.handler5);
  return router;
}

module.exports = createComboRouter;
