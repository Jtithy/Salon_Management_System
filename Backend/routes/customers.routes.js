const express = require("express");
const pool = require("../config/database");
const router = express.Router();

const clean = value => typeof value === "string" ? value.trim() : "";

router.get("/", async (_req, res, next) => {
  try {
    const [rows] = await pool.query(`
      SELECT c.id, c.full_name AS name, c.phone, c.email, c.notes,
             c.visit_count AS visits,
             COALESCE(SUM(i.paid_amount), 0) AS spend,
             MAX(i.created_at) AS lastTs
      FROM customers c
      LEFT JOIN invoices i ON i.customer_id = c.id AND i.status <> 'void'
      GROUP BY c.id, c.full_name, c.phone, c.email, c.notes, c.visit_count
      ORDER BY c.created_at DESC, c.id DESC
    `);
    res.json({ data: rows });
  } catch (error) { next(error); }
});

router.post("/", async (req, res, next) => {
  const name = clean(req.body?.name);
  const phone = clean(req.body?.phone);
  if (!name || !phone) return res.status(400).json({ message: "Name and phone are required." });
  if (name.length > 120 || phone.length > 25) return res.status(400).json({ message: "Name or phone is too long." });
  const email = clean(req.body?.email) || null;
  const notes = clean(req.body?.notes) || null;
  try {
    const code = `CUS-${Date.now().toString(36).toUpperCase()}`;
    const [result] = await pool.execute(
      "INSERT INTO customers (customer_code, full_name, phone, email, notes) VALUES (?, ?, ?, ?, ?)",
      [code, name, phone, email, notes]
    );
    const [rows] = await pool.execute(
      "SELECT id, full_name AS name, phone, email, notes, visit_count AS visits, 0 AS spend, NULL AS lastTs FROM customers WHERE id = ?",
      [result.insertId]
    );
    res.status(201).json({ data: rows[0] });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") return res.status(409).json({ message: "A customer with this phone number already exists." });
    next(error);
  }
});


router.put("/:id", async (req, res, next) => {
  const id = Number(req.params.id);
  const name = clean(req.body?.name);
  const phone = clean(req.body?.phone);
  if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ message: "Invalid customer ID." });
  if (!name || !phone) return res.status(400).json({ message: "Name and phone are required." });
  if (name.length > 120 || phone.length > 25) return res.status(400).json({ message: "Name or phone is too long." });
  try {
    const [result] = await pool.execute(
      "UPDATE customers SET full_name = ?, phone = ?, email = ?, notes = ? WHERE id = ?",
      [name, phone, clean(req.body?.email) || null, clean(req.body?.notes) || null, id]
    );
    if (!result.affectedRows) {
      const [exists] = await pool.execute("SELECT id FROM customers WHERE id = ?", [id]);
      if (!exists.length) return res.status(404).json({ message: "Customer not found." });
    }
    const [rows] = await pool.execute("SELECT id, full_name AS name, phone, email, notes, visit_count AS visits FROM customers WHERE id = ?", [id]);
    res.json({ data: rows[0] });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") return res.status(409).json({ message: "A customer with this phone number already exists." });
    next(error);
  }
});

router.delete("/:id", async (req, res, next) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ message: "Invalid customer ID." });
  try {
    const [result] = await pool.execute("DELETE FROM customers WHERE id = ?", [id]);
    if (!result.affectedRows) return res.status(404).json({ message: "Customer not found." });
    res.status(204).end();
  } catch (error) {
    if (error.code === "ER_ROW_IS_REFERENCED_2") return res.status(409).json({ message: "This customer has appointments that must be resolved before deletion." });
    next(error);
  }
});

module.exports = router;
