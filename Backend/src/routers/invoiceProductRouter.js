const express = require("express");
const { requireAuthentication, requireAdmin } = require("../middleware/auth");

function createInvoiceProductRouter(controller) {
  const router = express.Router();
  router.use(requireAuthentication, requireAdmin);
  router.get("/import/template", controller.handler0);
  router.post("/import/preview", controller.handler1);
  router.post("/import/confirm", controller.handler2);
  router.get("/export/data", controller.handler3);
  for (const format of ["excel", "csv"]) {
    router.get(`/export/${format}`, controller.exportForFormat(format));
  }
  return router;
}

module.exports = createInvoiceProductRouter;
