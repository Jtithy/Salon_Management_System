const express = require("express");
const router = express.Router();
const pool = require("../config/database");

router.get("/", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", message: "Salon Management API is running", database: "connected" });
  } catch (error) {
    // Keep credentials out of the response; log the diagnostic in the server terminal.
    console.error("MySQL health check failed:", error.code || error.message);
    res.status(503).json({
      status: "degraded",
      message: "API is running, but MySQL could not be reached. Check the server terminal and .env settings.",
      database: "disconnected",
      code: error.code || "DB_CONNECTION_FAILED"
    });
  }
});
module.exports = router;
