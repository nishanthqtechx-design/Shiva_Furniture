const express = require("express");
const { requireAuthentication, requireAdmin } = require("../middleware/auth");

function createReviewRouter(controller) {
  const router = express.Router();
  router.get("/product/:productId", controller.handler0);
  router.get("/product/:productId/mine", requireAuthentication, controller.handler1);
  router.get("/combo/:comboId", controller.handler2);
  router.get("/combo/:comboId/mine", requireAuthentication, controller.handler3);
  router.get("/published", controller.handler4);
  router.get("/admin/all", requireAuthentication, requireAdmin, controller.handler5);
  router.post("/", requireAuthentication, requireAdmin, controller.handler6);
  router.post("/customer", requireAuthentication, controller.handler7);
  router.post("/combo/customer", requireAuthentication, controller.handler8);
  router.put("/admin/:id/status", requireAuthentication, requireAdmin, controller.handler9);
  router.put("/admin/:id/reply", requireAuthentication, requireAdmin, controller.handler10);
  router.delete("/admin/:id", requireAuthentication, requireAdmin, controller.handler11);
  return router;
}

module.exports = createReviewRouter;
