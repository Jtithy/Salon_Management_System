
const express = require("express");
const pool = require("../config/database");

const router = express.Router();

// Helper: clean string values
const clean = (value) =>
  typeof value === "string" ? value.trim() : "";

// Helper: validate service ID
const parseId = (value) => {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};

// Helper: validate service input
const validateService = (body = {}) => {
  const name = clean(body.name);
  const category = clean(body.category) || "General";
  const duration = Number(body.duration);
  const price = Number(body.price);

  if (!name || name.length > 120) {
    return {
      error: "A service name (up to 120 characters) is required."
    };
  }

  if (
    !Number.isInteger(duration) ||
    duration < 1 ||
    duration > 1440
  ) {
    return {
      error: "Duration must be a whole number between 1 and 1440 minutes."
    };
  }

  if (
    !Number.isFinite(price) ||
    price < 0 ||
    price > 99999999
  ) {
    return {
      error: "Price must be a valid non-negative amount."
    };
  }

  if (category.length > 100) {
    return {
      error: "Category must not exceed 100 characters."
    };
  }

  return {
    data: { name, category, duration, price }
  };
};

// Helper: format database service rows
const mapService = (row) => ({
  id: row.id,
  name: row.name,
  category: row.category || "General",
  duration: Number(row.duration_minutes),
  price: Number(row.price),
  status: row.status
});

// Helper: common SELECT query
const SERVICE_SELECT = `
  SELECT
    id,
    name,
    category,
    duration_minutes,
    price,
    status
  FROM services
`;

// GET /api/services
// Return all active services
router.get("/", async (_req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `${SERVICE_SELECT}
       WHERE status = ?
       ORDER BY name ASC, id ASC`,
      ["active"]
    );

    return res.json({
      data: rows.map(mapService)
    });
  } catch (error) {
    return next(error);
  }
});

// GET /api/services/:id
// Return one active service
router.get("/:id", async (req, res, next) => {
  const id = parseId(req.params.id);

  if (!id) {
    return res.status(400).json({
      message: "Invalid service ID."
    });
  }

  try {
    const [rows] = await pool.execute(
      `${SERVICE_SELECT}
       WHERE id = ? AND status = ?
       LIMIT 1`,
      [id, "active"]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        message: "Service not found."
      });
    }

    return res.json({
      data: mapService(rows[0])
    });
  } catch (error) {
    return next(error);
  }
});

// POST /api/services
// Create a service
router.post("/", async (req, res, next) => {
  const validation = validateService(req.body);

  if (validation.error) {
    return res.status(400).json({
      message: validation.error
    });
  }

  const { name, category, duration, price } = validation.data;

  try {
    const [result] = await pool.execute(
      `INSERT INTO services
        (name, category, description, duration_minutes, price)
       VALUES (?, ?, ?, ?, ?)`,
      [name, category, "", duration, price]
    );

    const [rows] = await pool.execute(
      `${SERVICE_SELECT} WHERE id = ? LIMIT 1`,
      [result.insertId]
    );

    if (rows.length === 0) {
      return res.status(500).json({
        message: "Service was created but could not be retrieved."
      });
    }

    return res.status(201).json({
      message: "Service created successfully.",
      data: mapService(rows[0])
    });
  } catch (error) {
    return next(error);
  }
});

// PUT /api/services/:id
// Update a service
router.put("/:id", async (req, res, next) => {
  const id = parseId(req.params.id);

  if (!id) {
    return res.status(400).json({
      message: "Invalid service ID."
    });
  }

  const validation = validateService(req.body);

  if (validation.error) {
    return res.status(400).json({
      message: validation.error
    });
  }

  const { name, category, duration, price } = validation.data;

  try {
    const [existing] = await pool.execute(
      `SELECT id FROM services
       WHERE id = ? AND status = ?
       LIMIT 1`,
      [id, "active"]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        message: "Active service not found."
      });
    }

    await pool.execute(
      `UPDATE services
       SET name = ?,
           category = ?,
           description = ?,
           duration_minutes = ?,
           price = ?
       WHERE id = ? AND status = ?`,
      [name, category, "", duration, price, id, "active"]
    );

    const [rows] = await pool.execute(
      `${SERVICE_SELECT} WHERE id = ? LIMIT 1`,
      [id]
    );

    return res.json({
      message: "Service updated successfully.",
      data: mapService(rows[0])
    });
  } catch (error) {
    return next(error);
  }
});

// PATCH /api/services/:id/price
// Update only the price
router.patch("/:id/price", async (req, res, next) => {
  const id = parseId(req.params.id);
  const price = req.body?.price;

  if (!id) {
    return res.status(400).json({
      message: "Invalid service ID."
    });
  }

  // Reject missing, empty, and non-numeric values
  if (
    price === undefined ||
    price === null ||
    (typeof price === "string" && price.trim() === "") ||
    !Number.isFinite(Number(price)) ||
    Number(price) < 0 ||
    Number(price) > 99999999
  ) {
    return res.status(400).json({
      message: "Price must be a valid non-negative amount."
    });
  }

  try {
    const [result] = await pool.execute(
      `UPDATE services
       SET price = ?
       WHERE id = ? AND status = ?`,
      [Number(price), id, "active"]
    );

    if (result.affectedRows === 0) {
      const [existing] = await pool.execute(
        "SELECT id, status FROM services WHERE id = ? LIMIT 1",
        [id]
      );

      if (existing.length === 0 || existing[0].status !== "active") {
        return res.status(404).json({
          message: "Active service not found."
        });
      }
    }

    const [rows] = await pool.execute(
      `${SERVICE_SELECT} WHERE id = ? LIMIT 1`,
      [id]
    );

    return res.json({
      message: "Service price updated successfully.",
      data: mapService(rows[0])
    });
  } catch (error) {
    return next(error);
  }
});

// DELETE /api/services/:id
// Soft-delete: mark service inactive
router.delete("/:id", async (req, res, next) => {
  const id = parseId(req.params.id);

  if (!id) {
    return res.status(400).json({
      message: "Invalid service ID."
    });
  }

  try {
    const [result] = await pool.execute(
      `UPDATE services
       SET status = ?
       WHERE id = ? AND status = ?`,
      ["inactive", id, "active"]
    );

    if (result.affectedRows === 0) {
      const [existing] = await pool.execute(
        "SELECT id, status FROM services WHERE id = ? LIMIT 1",
        [id]
      );

      if (existing.length === 0) {
        return res.status(404).json({
          message: "Service not found."
        });
      }

      if (existing[0].status === "inactive") {
        return res.status(200).json({
          message: "Service is already inactive."
        });
      }
    }

    return res.status(200).json({
      message: "Service deactivated successfully."
    });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
