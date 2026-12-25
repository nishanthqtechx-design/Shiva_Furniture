function createSystemController(pool, getStartupState) {
  return {
    home(request, response) {
      const fs = require("node:fs");
      const path = require("node:path");
      const candidates = [
        path.resolve(__dirname, "../../../Frontend/dist"),
        path.resolve(__dirname, "../../public"),
      ];
      const indexPath = candidates.find((candidate) =>
        fs.existsSync(path.join(candidate, "index.html")));
      if (indexPath) {
        return response.type("html").send(
          fs.readFileSync(path.join(indexPath, "index.html"), "utf8"),
        );
      }
      return response.type("html").send("<!doctype html><html><body>Backend is running.</body></html>");
    },

    async health(request, response) {
      const state = getStartupState();
      if (state !== "ready") {
        return response.status(503).json({ status: state, database: "unavailable" });
      }

      try {
        await pool.query("SELECT 1");
        return response.json({ status: "ok", database: "connected" });
      } catch (error) {
        console.error("Database health check failed:", error);
        return response.status(503).json({ status: "error", database: "unavailable" });
      }
    },

    requireReady(request, response, next) {
      const state = getStartupState();
      if (state === "ready") return next();

      return response.status(503).json({
        message: state === "initializing"
          ? "Backend is initializing."
          : "Backend initialization failed.",
      });
    },

    handleError(error, request, response, next) {
      console.error("Backend request failed:", error);
      const status = Number.isInteger(error.status) && error.status >= 400 && error.status < 500
        ? error.status
        : 500;
      return response.status(status).json({ message: status === 500 ? "Internal server error." : error.message });
    },
  };
}

module.exports = { createSystemController };
