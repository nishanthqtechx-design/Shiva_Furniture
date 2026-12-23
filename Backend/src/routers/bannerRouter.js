const express = require("express");
const { requireAuthentication, requireAdmin } = require("../middleware/auth");

function createBannerRouter(controller) {
  const router = express.Router();
  router.use(requireAuthentication, requireAdmin);
  router.get("/", controller.handler0);
  router.post("/", controller.handler1);
  router.put("/:id", controller.handler2);
  router.delete("/:id", controller.handler3);
  return router;
}

function createPublicBannerRouter(controller) {
  const router = express.Router();
  router.get("/hero", controller.handler0);
  router.get("/offers", controller.handler1);
  return router;
}

module.exports = createBannerRouter;
module.exports.createPublicBannerRouter = createPublicBannerRouter;
