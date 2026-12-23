const express = require("express");
const { requireAuthentication, requireAdmin } = require("../middleware/auth");

function createStockRouter(controller) {
  const router = express.Router();
  router.use(requireAuthentication, requireAdmin);
  router.get("/", controller.handler0);
  router.get("/low-stock", controller.handler1);
  router.get("/movements", controller.handler2);
  router.post("/adjustment", controller.handler3);
  router.get("/settings", controller.handler4);
  router.put("/settings", controller.handler5);
  return router;
}

module.exports = createStockRouter;
