const express = require("express");
const pool = require("../config/database");
const router = express.Router();

const clean = value => typeof value === "string" ? value.trim() : "";
const mapService = row => ({
  id: row.id,
  name: row.name,
  category: row.category || "General",
  duration: Number(row.duration_minutes),
  price: Number(row.price),
  status: row.status
});

router.get("/", async (_req, res, next) => {
  try {
    const [rows] = await pool.query("SELECT id, name, category, duration_minutes, price, status FROM services WHERE status = 'active' ORDER BY name, id");
    res.json({ data: rows.map(mapService) });
  } catch (error) { next(error); }
});

router.post("/", async (req, res, next) => {
  const name = clean(req.body?.name);
  const category = clean(req.body?.category) || "General";
  const duration = Number(req.body?.duration);
  const price = Number(req.body?.price);
  if (!name || name.length > 120) return res.status(400).json({ message: "A service name (up to 120 characters) is required." });
  if (!Number.isInteger(duration) || duration < 1 || duration > 1440) return res.status(400).json({ message: "Duration must be a whole number between 1 and 1440 minutes." });
  if (!Number.isFinite(price) || price < 0 || price > 99999999) return res.status(400).json({ message: "Price must be a valid non-negative amount." });
  try {
    const [result] = await pool.execute(
      "INSERT INTO services (name, category, description, duration_minutes, price) VALUES (?, ?, ?, ?, ?)",
      [name, category, category, duration, price]
    );
    const [rows] = await pool.execute("SELECT id, name, category, duration_minutes, price, status FROM services WHERE id = ?", [result.insertId]);
    res.status(201).json({ data: mapService(rows[0]) });
  } catch (error) { next(error); }
});

router.patch("/:id/price", async (req, res, next) => {
  const id = Number(req.params.id);
  const price = Number(req.body?.price);
  if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ message: "Invalid service ID." });
  if (!Number.isFinite(price) || price < 0 || price > 99999999) return res.status(400).json({ message: "Price must be a valid non-negative amount." });
  try {
    const [result] = await pool.execute("UPDATE services SET price = ? WHERE id = ? AND status = 'active'", [price, id]);
    if (!result.affectedRows) {
      const [existing] = await pool.execute("SELECT id FROM services WHERE id = ?", [id]);
      if (!existing.length) return res.status(404).json({ message: "Service not found." });
    }
    const [rows] = await pool.execute("SELECT id, name, category, duration_minutes, price, status FROM services WHERE id = ?", [id]);
    res.json({ data: mapService(rows[0]) });
  } catch (error) { next(error); }
});


router.put("/:id", async (req, res, next) => {
  const id = Number(req.params.id);
  const name = clean(req.body?.name);
  const category = clean(req.body?.category) || "General";
  const duration = Number(req.body?.duration);
  const price = Number(req.body?.price);
  if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ message: "Invalid service ID." });
  if (!name || name.length > 120) return res.status(400).json({ message: "A service name (up to 120 characters) is required." });
  if (!Number.isInteger(duration) || duration < 1 || duration > 1440) return res.status(400).json({ message: "Duration must be a whole number between 1 and 1440 minutes." });
  if (!Number.isFinite(price) || price < 0 || price > 99999999) return res.status(400).json({ message: "Price must be a valid non-negative amount." });
  try {
    const [result] = await pool.execute(
      "UPDATE services SET name = ?, category = ?, description = ?, duration_minutes = ?, price = ? WHERE id = ?",
      [name, category, category, duration, price, id]
    );
    if (!result.affectedRows) {
      const [exists] = await pool.execute("SELECT id FROM services WHERE id = ?", [id]);
      if (!exists.length) return res.status(404).json({ message: "Service not found." });
    }
    const [rows] = await pool.execute("SELECT id, name, category, duration_minutes, price, status FROM services WHERE id = ?", [id]);
    res.json({ data: mapService(rows[0]) });
  } catch (error) { next(error); }
});

router.delete("/:id", async (req, res, next) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ message: "Invalid service ID." });
  try {
    const [result] = await pool.execute("UPDATE services SET status = 'inactive' WHERE id = ? AND status = 'active'", [id]);
    if (!result.affectedRows) {
      const [exists] = await pool.execute("SELECT id FROM services WHERE id = ?", [id]);
      if (!exists.length) return res.status(404).json({ message: "Service not found." });
    }
    res.status(204).end();
  } catch (error) { next(error); }
});

module.exports = router;
