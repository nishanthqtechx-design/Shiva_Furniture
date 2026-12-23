const express = require("express");
const { requireAuthentication, requireAdmin } = require("../middleware/auth");

function createReportsRouter(controller) {
  const router = express.Router();
  router.use(requireAuthentication, requireAdmin);
  router.get("/options", controller.handler0);
  router.get("/summary", controller.handler1);
  router.get("/:type", controller.handler2);
  router.post("/suppliers", controller.handler3);
  router.post("/purchases", controller.handler4);
  router.post("/purchase-payments", controller.handler5);
  router.post("/expenses", controller.handler6);
  router.post("/purchase-returns", controller.handler7);
  return router;
}

module.exports = createReportsRouter;
