const express = require("express");
const router = express.Router();
const pool = require("../config/database");

router.get("/", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", message: "Salon Management API is running", database: "connected" });
  } catch (error) {
    res.status(503).json({ status: "degraded", message: "API is running but database connection failed", database: "disconnected" });
  }
});
module.exports = router;
