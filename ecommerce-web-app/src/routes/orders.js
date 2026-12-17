const express = require("express");
const pool = require("../db");
const { authenticate, adminOnly } = require("../middleware/auth");
const router = express.Router();
router.use(authenticate);

const validStatuses = ["placed", "processing", "shipped", "delivered", "cancelled"];

router.post("/", async (req, res, next) => {
  const connection = await pool.getConnection();
  try {
    const { items, shipping_address } = req.body;
    if (!Array.isArray(items) || !items.length || !shipping_address?.trim()) {
      connection.release();
      return res.status(400).json({ message: "Your cart and shipping address are required." });
    }
    const quantities = new Map();
    for (const item of items) {
      const id = Number(item.product_id), quantity = Number(item.quantity);
      if (!Number.isInteger(id) || id < 1 || !Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
        connection.release();
        return res.status(400).json({ message: "Invalid product or quantity in cart." });
      }
      quantities.set(id, (quantities.get(id) || 0) + quantity);
    }

    await connection.beginTransaction();
    const validated = [];
    let total = 0;
    for (const [id, quantity] of quantities) {
      const [rows] = await connection.execute(
        "SELECT id,name,price,stock FROM products WHERE id=? AND is_active=1 FOR UPDATE", [id]
      );
      if (!rows.length) throw new Error("A product in your cart is no longer available.");
      const product = rows[0];
      if (product.stock < quantity) throw new Error(`Not enough stock for ${product.name}.`);
      const unitPrice = Number(product.price);
      total += unitPrice * quantity;
      validated.push({ ...product, quantity, unitPrice });
    }

    const [orderResult] = await connection.execute(
      "INSERT INTO orders (user_id,total_amount,shipping_address,status) VALUES (?,?,?,'placed')",
      [req.user.id, total.toFixed(2), shipping_address.trim()]
    );
    for (const item of validated) {
      await connection.execute(
        "INSERT INTO order_items (order_id,product_id,product_name,unit_price,quantity) VALUES (?,?,?,?,?)",
        [orderResult.insertId, item.id, item.name, item.unitPrice.toFixed(2), item.quantity]
      );
      await connection.execute("UPDATE products SET stock=stock-? WHERE id=?", [item.quantity, item.id]);
    }
    await connection.commit();
    res.status(201).json({ message: "Order placed successfully.", order_id: orderResult.insertId, total_amount: Number(total.toFixed(2)) });
  } catch (e) {
    await connection.rollback();
    res.status(400).json({ message: e.message || "Could not place order." });
  } finally { connection.release(); }
});

router.get("/my", async (req, res, next) => {
  try {
    const [orders] = await pool.execute(
      "SELECT id,total_amount,status,shipping_address,created_at FROM orders WHERE user_id=? ORDER BY created_at DESC", [req.user.id]
    );
    for (const order of orders) {
      const [items] = await pool.execute(
        "SELECT product_name,unit_price,quantity FROM order_items WHERE order_id=?", [order.id]
      );
      order.items = items;
    }
    res.json(orders);
  } catch (e) { next(e); }
});

router.get("/", adminOnly, async (req, res, next) => {
  try {
    const [orders] = await pool.execute(
      `SELECT o.id,o.total_amount,o.status,o.shipping_address,o.created_at,u.name AS customer_name,u.email AS customer_email
       FROM orders o JOIN users u ON u.id=o.user_id ORDER BY o.created_at DESC`
    );
    res.json(orders);
  } catch (e) { next(e); }
});

router.patch("/:id/status", adminOnly, async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!validStatuses.includes(status)) return res.status(400).json({ message: "Invalid order status." });
    const [result] = await pool.execute("UPDATE orders SET status=? WHERE id=?", [status, req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ message: "Order not found." });
    res.json({ message: "Order status updated." });
  } catch (e) { next(e); }
});

module.exports = router;
