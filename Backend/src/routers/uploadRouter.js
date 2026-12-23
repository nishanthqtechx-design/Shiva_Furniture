const express = require("express");
const { requireAuthentication, requireAdmin } = require("../middleware/auth");

function createUploadRouter(controller) {
  const router = express.Router();
  router.post("/products/upload", requireAuthentication, requireAdmin, controller.handler0);
  router.post("/combos/upload", requireAuthentication, requireAdmin, controller.handler1);
  router.post("/reviews/upload", requireAuthentication, controller.handler2);
  router.post("/uploads/banners", requireAuthentication, requireAdmin, controller.handler3);
  router.post("/uploads/categories", requireAuthentication, requireAdmin, controller.handler4);
  router.post("/uploads/profile-image", requireAuthentication, controller.handler5);
  router.post("/uploads/images", requireAuthentication, requireAdmin, controller.handler6);
  router.post("/uploads/image", requireAuthentication, requireAdmin, controller.handler7);
  router.post("/uploads/document", requireAuthentication, requireAdmin, controller.handler8);
  return router;
}

module.exports = createUploadRouter;
