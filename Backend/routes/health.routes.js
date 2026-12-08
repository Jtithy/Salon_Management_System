const express = require("express");
const router = express.Router();
const db = require("../config/database");

router.get("/", (_req, res) => {
  try {
    db.prepare("SELECT 1 AS ok").get();
    return res.json({
      status: "ok",
      message: "Salon Management API is running",
      database: "connected",
      engine: "SQLite"
    });
  } catch (error) {
    console.error("SQLite health check failed:", error.code || error.message);
    return res.status(503).json({
      status: "degraded",
      message: "API is running, but the SQLite database could not be accessed.",
      database: "disconnected",
      engine: "SQLite"
    });
  }
});

module.exports = router;
