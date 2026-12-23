const express = require("express");
const { requireAuthentication, requireAdmin } = require("../middleware/auth");

function createOfferRouter(controller) {
  const router = express.Router();
  router.get("/", controller.handler0);
  router.use(requireAuthentication, requireAdmin);
  router.get("/admin", controller.handler1);
  router.post("/", controller.handler2);
  router.patch("/:id/header", controller.handler3);
  router.put("/:id", controller.handler4);
  router.delete("/:id", controller.handler5);
  return router;
}

module.exports = createOfferRouter;
