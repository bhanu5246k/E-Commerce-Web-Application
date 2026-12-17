const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const pool = require("../db");
const { authenticate } = require("../middleware/auth");

const router = express.Router();
const signToken = user => jwt.sign(
  { id: user.id, name: user.name, email: user.email, role: user.role },
  process.env.JWT_SECRET, { expiresIn: "7d" }
);

router.post("/register", async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (!name?.trim() || !email?.trim() || !password) return res.status(400).json({ message: "Name, email and password are required." });
    if (password.length < 8) return res.status(400).json({ message: "Password must be at least 8 characters." });
    const [found] = await pool.execute("SELECT id FROM users WHERE email = ?", [email.trim().toLowerCase()]);
    if (found.length) return res.status(409).json({ message: "Email is already registered." });
    const hash = await bcrypt.hash(password, 12);
    const [result] = await pool.execute(
      "INSERT INTO users (name,email,password_hash,role) VALUES (?,?,?,'user')",
      [name.trim(), email.trim().toLowerCase(), hash]
    );
    const user = { id: result.insertId, name: name.trim(), email: email.trim().toLowerCase(), role: "user" };
    res.status(201).json({ token: signToken(user), user });
  } catch (e) { next(e); }
});

router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: "Email and password are required." });
    const [rows] = await pool.execute("SELECT id,name,email,password_hash,role FROM users WHERE email = ?", [email.trim().toLowerCase()]);
    if (!rows.length || !(await bcrypt.compare(password, rows[0].password_hash))) {
      return res.status(401).json({ message: "Incorrect email or password." });
    }
    const user = { id: rows[0].id, name: rows[0].name, email: rows[0].email, role: rows[0].role };
    res.json({ token: signToken(user), user });
  } catch (e) { next(e); }
});

router.get("/me", authenticate, async (req, res, next) => {
  try {
    const [rows] = await pool.execute("SELECT id,name,email,role FROM users WHERE id = ?", [req.user.id]);
    if (!rows.length) return res.status(404).json({ message: "User not found." });
    res.json(rows[0]);
  } catch (e) { next(e); }
});

module.exports = router;
