const express = require("express");
const { requireAuthentication, requireAdmin } = require("../middleware/auth");

function createInvoiceRouter(controller) {
  const router = express.Router();
  router.use(requireAuthentication, requireAdmin);
  router.get("/payments", controller.handler0);
  router.get("/", controller.handler1);
  router.post("/", controller.handler2);
  router.get("/:id", controller.handler3);
  router.post("/:id/payments", controller.handler4);
  router.post("/:id/finalize", controller.handler5);
  router.get("/:id/credit-notes", controller.handler6);
  router.post("/:id/credit-notes", controller.handler7);
  router.post("/:id/cancel", controller.handler8);
  return router;
}

module.exports = createInvoiceRouter;
