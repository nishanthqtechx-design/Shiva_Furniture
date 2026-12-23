const express = require("express");
const { requireAuthentication, requireAdmin } = require("../middleware/auth");

function createOrderRouter(controller) {
  const router = express.Router();
  const requireAdminAccess = [requireAuthentication, requireAdmin];
  router.post("/checkout", requireAuthentication, controller.handler0);
  router.post("/checkout/apply-coupon", requireAuthentication, controller.handler1);
  router.post("/checkout/payment-order", requireAuthentication, controller.handler2);
  router.post("/checkout/verify-payment", requireAuthentication, controller.handler3);
  router.get("/mine", requireAuthentication, controller.handler4);
  router.get("/", ...requireAdminAccess, controller.handler5);
  router.post("/", ...requireAdminAccess, controller.handler6);
  router.put("/:id/status", ...requireAdminAccess, controller.handler7);
  router.get("/:id", ...requireAdminAccess, controller.handler8);
  return router;
}

module.exports = createOrderRouter;
