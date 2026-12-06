
const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config({
  path: path.resolve(__dirname, "../.env")
});

// Import route modules
const healthRoutes = require("./routes/health.routes");
const customerRoutes = require("./routes/customers.routes");
const serviceRoutes = require("./routes/services.routes");

// Initialize Express
const app = express();
const PORT = Number(process.env.PORT || 3000);
const HOST = "127.0.0.1";
const frontendPath = path.resolve(__dirname, "../Frontend");

// Middleware
app.use(cors({
  origin: process.env.CORS_ORIGIN || true
}));
app.use(express.json({ limit: "1mb" }));

// API information
app.get("/api", (_req, res) => {
  res.json({
    name: "GD-03 Salon Management API",
    version: "1.0.0",
    status: "running"
  });
});

// Register API routes
app.use("/api/health", healthRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/services", serviceRoutes);

// Serve frontend files
app.use(express.static(frontendPath));

// Frontend fallback
app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api/")) {
    return next();
  }

  res.sendFile(
    path.join(frontendPath, "index.html"),
    (err) => {
      if (err) next(err);
    }
  );
});

// Centralized error handler
app.use((err, _req, res, _next) => {
  console.error(
    "API request failed:",
    err.code || err.message
  );

  if (
    err.code === "ER_NO_SUCH_TABLE" ||
    err.code === "ER_BAD_FIELD_ERROR"
  ) {
    return res.status(503).json({
      message:
        "Database schema is not up to date. Check database/salon_management.sql and apply the required migrations."
    });
  }

  res.status(500).json({
    message: "Internal server error"
  });
});

// Start server
let server;

function startServer() {
  if (server) {
    return Promise.resolve(server);
  }

  return new Promise((resolve, reject) => {
    const newServer = app.listen(PORT, HOST);

    server = newServer;

    newServer.once("listening", () => {
      console.log(
        `Salon Management server: http://${HOST}:${PORT}`
      );

      resolve(newServer);
    });

    newServer.once("error", (err) => {
      server = null;
      reject(err);
    });
  });
}

// Start when executed through npm start
if (require.main === module) {
  startServer().catch((err) => {
    console.error("Failed to start server:", err);
    process.exitCode = 1;
  });
}

// Export for testing
module.exports = { app, startServer };
