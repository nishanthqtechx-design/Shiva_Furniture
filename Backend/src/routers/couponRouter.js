const express = require("express");
const { requireAuthentication, requireAdmin } = require("../middleware/auth");

function createCouponRouter(controller) {
  const router = express.Router();
  router.use(requireAuthentication, requireAdmin);
  router.get("/", controller.handler0);
  router.post("/", controller.handler1);
  router.put("/:id", controller.handler2);
  router.delete("/:id", controller.handler3);
  return router;
}

module.exports = createCouponRouter;
