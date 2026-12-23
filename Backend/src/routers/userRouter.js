const express = require("express");
const { requireAuthentication, requireAdmin } = require("../middleware/auth");

function createUserRouter(controller) {
  const router = express.Router();
  router.get("/me", requireAuthentication, controller.handler0);
  router.put("/me", requireAuthentication, controller.handler1);
  router.put("/me/password", requireAuthentication, controller.handler2);
  router.get("/me/addresses", requireAuthentication, controller.handler3);
  router.post("/me/addresses", requireAuthentication, controller.handler4);
  router.put("/me/addresses/:id", requireAuthentication, controller.handler5);
  router.put("/me/addresses/:id/default", requireAuthentication, controller.handler6);
  router.delete("/me/addresses/:id", requireAuthentication, controller.handler7);
  router.delete("/me", requireAuthentication, controller.handler8);
  router.get("/", requireAuthentication, requireAdmin, controller.handler9);
  router.put("/:id", requireAuthentication, requireAdmin, controller.handler10);
  router.delete("/:id", requireAuthentication, requireAdmin, controller.handler11);
  return router;
}

module.exports = createUserRouter;
