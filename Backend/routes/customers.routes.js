
const express = require("express");
const router = express.Router();
const pool = require("../config/database");

// GET /api/customers - Retrieve customers from MySQL
router.get("/", async (_req, res) => {
  try {
    const [customers] = await pool.query(`
      SELECT
        c.id,
        c.full_name AS name,
        c.phone,
        c.visit_count AS visits,
        COALESCE(SUM(i.total), 0) AS spend,
        MAX(i.created_at) AS lastTs
      FROM customers c
      LEFT JOIN invoices i ON i.customer_id = c.id
      GROUP BY
        c.id,
        c.full_name,
        c.phone,
        c.visit_count,
        c.created_at
      ORDER BY c.created_at DESC
    `);

    res.json(customers);
  } catch (error) {
    console.error("Get customers failed:", error.code, error.message);
    res.status(500).json({ message: "Failed to retrieve customers" });
  }
});

// POST /api/customers - Add a customer to MySQL
router.post("/", async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();
    const phone = String(req.body.phone || "").trim();

    if (!name || !phone) {
      return res.status(400).json({
        message: "Customer name and phone are required"
      });
    }

    const [result] = await pool.execute(
      `INSERT INTO customers (full_name, phone)
       VALUES (?, ?)`,
      [name, phone]
    );

    res.status(201).json({
      id: result.insertId,
      name,
      phone,
      visits: 0,
      spend: 0,
      lastTs: null
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "A customer with this phone number already exists"
      });
    }

    console.error("Add customer failed:", error.code, error.message);
    res.status(500).json({ message: "Failed to add customer" });
  }
});

module.exports = router;
