const express = require("express");
const { requireAuthentication, requireAdmin } = require("../middleware/auth");

function createYoutubeVideoRouter(controller) {
  const router = express.Router();
  const authenticateAdmin = [requireAuthentication, requireAdmin];
  router.get("/next-id", ...authenticateAdmin, controller.handler0);
  router.get("/", ...authenticateAdmin, controller.handler1);
  router.post("/upload-thumbnail", ...authenticateAdmin, controller.handler2);
  router.post("/upload-video", ...authenticateAdmin, controller.handler3);
  router.post("/upload-documents", ...authenticateAdmin, controller.handler4);
  router.post("/", ...authenticateAdmin, controller.handler5);
  router.put("/:id", ...authenticateAdmin, controller.handler6);
  router.delete("/:id", ...authenticateAdmin, controller.handler7);
  return router;
}

module.exports = createYoutubeVideoRouter;
