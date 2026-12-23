const express = require("express");
const { requireAuthentication, requireAdmin } = require("../middleware/auth");

function createDealerRouter(controller) {
  const router = express.Router();
  router.use(requireAuthentication, requireAdmin);
  router.get("/", controller.handler0);
  router.post("/", controller.handler1);
  router.get("/:id", controller.handler2);
  router.put("/:id", controller.handler3);
  router.delete("/:id", controller.handler4);
  return router;
}

module.exports = createDealerRouter;
