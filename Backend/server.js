const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });

const healthRoutes = require("./routes/health.routes");
const app = express();
const PORT = Number(process.env.PORT || 3000);
const frontendPath = path.resolve(__dirname, "../Frontend");

app.use(cors({ origin: process.env.CORS_ORIGIN || true }));
app.use(express.json({ limit: "1mb" }));
app.get("/api", (_req, res) => res.json({ name: "GD-03 Salon Management API", version: "1.0.0" }));
app.use("/api/health", healthRoutes);
app.use(express.static(frontendPath));
app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api/")) return next();
  res.sendFile(path.join(frontendPath, "index.html"));
});
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ message: "Internal server error" });
});

let server;
function startServer() {
  if (server) return Promise.resolve(server);
  return new Promise((resolve, reject) => {
    server = app.listen(PORT, "127.0.0.1", () => {
      console.log(`Salon Management server: http://127.0.0.1:${PORT}`);
      resolve(server);
    });
    server.once("error", reject);
  });
}
if (require.main === module) startServer().catch(err => { console.error(err); process.exit(1); });
module.exports = { app, startServer };
