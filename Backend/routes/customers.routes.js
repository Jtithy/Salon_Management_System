const express = require("express");
const router = express.Router();
const db = require("../config/database");

// GET /api/customers
router.get("/", (_req, res, next) => {
  try {
    const customers = db.prepare(`
      SELECT
        c.id,
        c.full_name AS name,
        c.phone,
        c.visit_count AS visits,
        COALESCE(SUM(i.total), 0) AS spend,
        MAX(i.created_at) AS lastTs
      FROM customers c
      LEFT JOIN invoices i ON i.customer_id = c.id
      GROUP BY c.id, c.full_name, c.phone, c.visit_count, c.created_at
      ORDER BY c.created_at DESC, c.id DESC
    `).all();

    // The frontend reads result.data, so keep the response shape consistent.
    return res.json({ data: customers });
  } catch (error) {
    return next(error);
  }
});

// POST /api/customers
router.post("/", (req, res, next) => {
  const name = String(req.body?.name || "").trim();
  const phone = String(req.body?.phone || "").trim();

  if (!name || !phone) {
    return res.status(400).json({
      message: "Customer name and phone are required."
    });
  }

  try {
    const result = db.prepare(`
      INSERT INTO customers (full_name, phone)
      VALUES (?, ?)
    `).run(name, phone);

    return res.status(201).json({
      message: "Customer created successfully.",
      data: {
        id: Number(result.lastInsertRowid),
        name,
        phone,
        visits: 0,
        spend: 0,
        lastTs: null
      }
    });
  } catch (error) {
    if (
      error.code === "SQLITE_CONSTRAINT_UNIQUE" ||
      /UNIQUE constraint failed: customers\.phone/i.test(error.message || "")
    ) {
      return res.status(409).json({
        message: "A customer with this phone number already exists."
      });
    }
    return next(error);
  }
});

module.exports = router;
