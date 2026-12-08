const express = require("express");
const db = require("../config/database");

const router = express.Router();

const clean = value => typeof value === "string" ? value.trim() : "";

const parseId = value => {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};

const validateService = (body = {}) => {
  const name = clean(body.name);
  const category = clean(body.category) || "General";
  const duration = Number(body.duration);
  const price = Number(body.price);

  if (!name || name.length > 120) {
    return { error: "A service name (up to 120 characters) is required." };
  }
  if (!Number.isInteger(duration) || duration < 1 || duration > 1440) {
    return { error: "Duration must be a whole number between 1 and 1440 minutes." };
  }
  if (!Number.isFinite(price) || price < 0 || price > 99999999) {
    return { error: "Price must be a valid non-negative amount." };
  }
  if (category.length > 80) {
    return { error: "Category must not exceed 80 characters." };
  }
  return { data: { name, category, duration, price } };
};

const mapService = row => ({
  id: row.id,
  name: row.name,
  category: row.category || "General",
  duration: Number(row.duration_minutes),
  price: Number(row.price),
  status: row.status
});

const SERVICE_SELECT = `
  SELECT id, name, category, duration_minutes, price, status
  FROM services
`;

// GET /api/services - list active services
router.get("/", (_req, res, next) => {
  try {
    const rows = db.prepare(`
      ${SERVICE_SELECT}
      WHERE status = ?
      ORDER BY name ASC, id ASC
    `).all("active");
    return res.json({ data: rows.map(mapService) });
  } catch (error) {
    return next(error);
  }
});

// GET /api/services/:id
router.get("/:id", (req, res, next) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: "Invalid service ID." });

  try {
    const row = db.prepare(`${SERVICE_SELECT} WHERE id = ? AND status = ? LIMIT 1`)
      .get(id, "active");
    if (!row) return res.status(404).json({ message: "Service not found." });
    return res.json({ data: mapService(row) });
  } catch (error) {
    return next(error);
  }
});

// POST /api/services
router.post("/", (req, res, next) => {
  const validation = validateService(req.body);
  if (validation.error) return res.status(400).json({ message: validation.error });
  const { name, category, duration, price } = validation.data;

  try {
    const result = db.prepare(`
      INSERT INTO services (name, category, description, duration_minutes, price)
      VALUES (?, ?, ?, ?, ?)
    `).run(name, category, "", duration, price);

    const row = db.prepare(`${SERVICE_SELECT} WHERE id = ? LIMIT 1`)
      .get(Number(result.lastInsertRowid));
    return res.status(201).json({
      message: "Service created successfully.",
      data: mapService(row)
    });
  } catch (error) {
    return next(error);
  }
});

// PUT /api/services/:id - update all editable service fields
router.put("/:id", (req, res, next) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: "Invalid service ID." });

  const validation = validateService(req.body);
  if (validation.error) return res.status(400).json({ message: validation.error });
  const { name, category, duration, price } = validation.data;

  try {
    const existing = db.prepare(
      "SELECT id FROM services WHERE id = ? AND status = ? LIMIT 1"
    ).get(id, "active");
    if (!existing) return res.status(404).json({ message: "Active service not found." });

    db.prepare(`
      UPDATE services
      SET name = ?, category = ?, description = ?, duration_minutes = ?, price = ?
      WHERE id = ? AND status = ?
    `).run(name, category, "", duration, price, id, "active");

    const row = db.prepare(`${SERVICE_SELECT} WHERE id = ? LIMIT 1`).get(id);
    return res.json({ message: "Service updated successfully.", data: mapService(row) });
  } catch (error) {
    return next(error);
  }
});

// PATCH /api/services/:id/price
router.patch("/:id/price", (req, res, next) => {
  const id = parseId(req.params.id);
  const rawPrice = req.body?.price;

  if (!id) return res.status(400).json({ message: "Invalid service ID." });
  if (
    rawPrice === undefined || rawPrice === null ||
    (typeof rawPrice === "string" && rawPrice.trim() === "") ||
    !Number.isFinite(Number(rawPrice)) || Number(rawPrice) < 0 || Number(rawPrice) > 99999999
  ) {
    return res.status(400).json({ message: "Price must be a valid non-negative amount." });
  }

  try {
    const existing = db.prepare(
      "SELECT id, status FROM services WHERE id = ? LIMIT 1"
    ).get(id);
    if (!existing || existing.status !== "active") {
      return res.status(404).json({ message: "Active service not found." });
    }

    db.prepare("UPDATE services SET price = ? WHERE id = ? AND status = ?")
      .run(Number(rawPrice), id, "active");
    const row = db.prepare(`${SERVICE_SELECT} WHERE id = ? LIMIT 1`).get(id);
    return res.json({ message: "Service price updated successfully.", data: mapService(row) });
  } catch (error) {
    return next(error);
  }
});

// DELETE /api/services/:id - soft-delete by marking inactive
router.delete("/:id", (req, res, next) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: "Invalid service ID." });

  try {
    const existing = db.prepare("SELECT id, status FROM services WHERE id = ? LIMIT 1").get(id);
    if (!existing) return res.status(404).json({ message: "Service not found." });
    if (existing.status === "inactive") {
      return res.json({ message: "Service is already inactive." });
    }

    db.prepare("UPDATE services SET status = ? WHERE id = ?")
      .run("inactive", id);
    return res.json({ message: "Service deactivated successfully." });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
