const express = require("express");
const pool = require("../db");
const { authenticate, adminOnly } = require("../middleware/auth");
const router = express.Router();

router.get("/", async (req, res, next) => {
  try {
    const [rows] = await pool.execute("SELECT id,name,description,category,price,image_url,stock,created_at FROM products WHERE is_active=1 ORDER BY created_at DESC");
    res.json(rows);
  } catch (e) { next(e); }
});

router.post("/", authenticate, adminOnly, async (req, res, next) => {
  try {
    const { name, description = "", category = "General", price, image_url = "", stock = 0 } = req.body;
    if (!name?.trim() || !Number.isFinite(Number(price)) || Number(price) < 0 || !Number.isInteger(Number(stock)) || Number(stock) < 0) {
      return res.status(400).json({ message: "Enter a product name, valid price and non-negative whole-number stock." });
    }
    const [result] = await pool.execute(
      "INSERT INTO products (name,description,category,price,image_url,stock) VALUES (?,?,?,?,?,?)",
      [name.trim(), description, category, Number(price), image_url, Number(stock)]
    );
    const [rows] = await pool.execute("SELECT id,name,description,category,price,image_url,stock FROM products WHERE id=?", [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (e) { next(e); }
});

router.put("/:id", authenticate, adminOnly, async (req, res, next) => {
  try {
    const { name, description = "", category = "General", price, image_url = "", stock = 0 } = req.body;
    if (!name?.trim() || !Number.isFinite(Number(price)) || Number(price) < 0 || !Number.isInteger(Number(stock)) || Number(stock) < 0) {
      return res.status(400).json({ message: "Enter a product name, valid price and non-negative whole-number stock." });
    }
    const [result] = await pool.execute(
      "UPDATE products SET name=?,description=?,category=?,price=?,image_url=?,stock=? WHERE id=? AND is_active=1",
      [name.trim(), description, category, Number(price), image_url, Number(stock), req.params.id]
    );
    if (!result.affectedRows) return res.status(404).json({ message: "Product not found." });
    const [rows] = await pool.execute("SELECT id,name,description,category,price,image_url,stock FROM products WHERE id=?", [req.params.id]);
    res.json(rows[0]);
  } catch (e) { next(e); }
});

router.delete("/:id", authenticate, adminOnly, async (req, res, next) => {
  try {
    const [result] = await pool.execute("UPDATE products SET is_active=0 WHERE id=? AND is_active=1", [req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ message: "Product not found." });
    res.json({ message: "Product removed from catalog." });
  } catch (e) { next(e); }
});

module.exports = router;
