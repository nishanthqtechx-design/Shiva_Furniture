const express = require("express");

function createAuthRouter(authController) {
  const router = express.Router();

  router.get("/", authController.index);
  router.post("/register", authController.register);
  router.post("/login", authController.login);
  router.post("/google-login", authController.googleLogin);
  router.post("/google", authController.googleLogin);

  return router;
}

module.exports = createAuthRouter;
