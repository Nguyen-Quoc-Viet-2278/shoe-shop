const express = require("express");
const router = express.Router();
const { query, transaction } = require("../db");
const auth = require("../middleware/auth");

function requireManager(req, res, next) {
  if (!["admin", "manager"].includes(req.user?.role))
    return res.status(403).json({ error: "Không có quyền" });
  next();
}

function normalizeCategory({ name, slug }) {
  const cleanName = typeof name === "string" ? name.trim() : "";
  const cleanSlug = (typeof slug === "string" && slug.trim()
    ? slug
    : cleanName.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D")
  ).trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return { name: cleanName, slug: cleanSlug };
}

router.get("/", auth, requireManager, async (_req, res) => {
  try {
    const [rows] = await query("SELECT id, name, slug, created_at FROM categories ORDER BY name");
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/", auth, requireManager, async (req, res) => {
  const { name, slug } = normalizeCategory(req.body);
  if (!name || name.length > 100 || !slug || slug.length > 100)
    return res.status(400).json({ error: "Tên hoặc mã danh mục không hợp lệ" });
  try {
    const [rows] = await query(
      "INSERT INTO categories (name, slug) OUTPUT INSERTED.id VALUES (?, ?)",
      [name, slug]
    );
    res.status(201).json({ success: true, id: rows[0].id });
  } catch (err) {
    if (err.number === 2627 || err.number === 2601)
      return res.status(409).json({ error: "Mã danh mục đã tồn tại" });
    res.status(500).json({ error: err.message });
  }
});

router.put("/:id", auth, requireManager, async (req, res) => {
  const { name, slug } = normalizeCategory(req.body);
  if (!name || name.length > 100 || !slug || slug.length > 100)
    return res.status(400).json({ error: "Tên hoặc mã danh mục không hợp lệ" });
  try {
    const updated = await transaction(async (queryTx) => {
      const [existing] = await queryTx("SELECT slug FROM categories WHERE id = ?", [req.params.id]);
      if (!existing.length) return false;
      const oldSlug = existing[0].slug;
      const [rows] = await queryTx(
        "UPDATE categories SET name = ?, slug = ? OUTPUT INSERTED.id WHERE id = ?",
        [name, slug, req.params.id]
      );
      if (!rows.length) return false;
      if (oldSlug !== slug)
        await queryTx("UPDATE products SET category = ? WHERE category = ?", [slug, oldSlug]);
      return true;
    });
    if (!updated) return res.status(404).json({ error: "Không tìm thấy danh mục" });
    res.json({ success: true });
  } catch (err) {
    if (err.number === 2627 || err.number === 2601)
      return res.status(409).json({ error: "Mã danh mục đã tồn tại" });
    res.status(500).json({ error: err.message });
  }
});

router.delete("/:id", auth, requireManager, async (req, res) => {
  try {
    const [categories] = await query("SELECT slug FROM categories WHERE id = ?", [req.params.id]);
    if (!categories.length) return res.status(404).json({ error: "Không tìm thấy danh mục" });
    const [products] = await query("SELECT COUNT(*) AS count FROM products WHERE category = ?", [categories[0].slug]);
    if (Number(products[0].count) > 0)
      return res.status(409).json({ error: "Không thể xóa danh mục đang có sản phẩm" });
    await query("DELETE FROM categories WHERE id = ?", [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
