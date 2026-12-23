const express = require("express");

function createSystemRouter(controller) {
  const router = express.Router();

  router.get("/", controller.home);
  router.get("/api/health", controller.health);
  router.use("/api", controller.requireReady);

  return router;
}

module.exports = createSystemRouter;
