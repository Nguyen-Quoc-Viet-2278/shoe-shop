const express = require("express");
const fs = require("fs");
const path = require("path");
const multer = require("multer");
const router = express.Router();
const { query } = require("../db");
const auth = require("../middleware/auth");
const defaultProducts = require("../data/defaultProducts");

const uploadDirectory = path.join(__dirname, "..", "uploads", "products");
fs.mkdirSync(uploadDirectory, { recursive: true });
const upload = multer({
  storage: multer.diskStorage({
    destination: uploadDirectory,
    filename: (_req, file, callback) => {
      const extension = path.extname(file.originalname).toLowerCase();
      callback(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${extension}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.mimetype))
      return callback(new Error("Chỉ hỗ trợ ảnh JPG, PNG hoặc WebP"));
    callback(null, true);
  },
});

function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user?.role))
      return res.status(403).json({ error: "Không có quyền" });
    next();
  };
}

function parseProduct(row) {
  return {
    ...row,
    sizes: tryParse(row.sizes, []),
    info: tryParse(row.info, []),
    details: tryParse(row.details, []),
    colors: tryParse(row.colors, []),
    variants: tryParse(row.variants, []),
  };
}

function tryParse(val, fallback) {
  try { return JSON.parse(val || "null") ?? fallback; } catch { return fallback; }
}

function hasInvalidVariants(variants) {
  if (!Array.isArray(variants)) return true;
  const keys = new Set();
  for (const variant of variants) {
    if (!variant || typeof variant !== "object" ||
        !Number.isInteger(Number(variant.size)) ||
        Number(variant.size) <= 0 ||
        typeof variant.color !== "string" ||
        variant.color.length > 50 ||
        !Number.isInteger(Number(variant.stock)) ||
        Number(variant.stock) < 0) return true;
    const key = `${Number(variant.size)}:${variant.color}`;
    if (keys.has(key)) return true;
    keys.add(key);
  }
  return false;
}

// POST /api/products/upload-image — admin/manager
router.post("/upload-image", auth, requireRole("admin", "manager"), (req, res) => {
  upload.single("image")(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.message });
    if (!req.file) return res.status(400).json({ error: "Vui lòng chọn ảnh" });
    const baseUrl = process.env.PUBLIC_API_URL || `http://localhost:${process.env.PORT || 5000}`;
    res.status(201).json({ url: `${baseUrl}/uploads/products/${req.file.filename}` });
  });
});

// GET /api/products
router.get("/", async (req, res) => {
  try {
    const [rows] = await query("SELECT * FROM products ORDER BY id ASC");
    if (!Array.isArray(rows) || rows.length === 0) {
      return res.json(defaultProducts);
    }
    res.json(rows.map(parseProduct));
  } catch (err) {
    return res.json(defaultProducts);
  }
});

// GET /api/products/:id
router.get("/:id", async (req, res) => {
  try {
    const [rows] = await query("SELECT * FROM products WHERE id = ?", [req.params.id]);
    if (!rows.length) {
      const fallback = defaultProducts.find((product) => String(product.id) === String(req.params.id));
      if (!fallback) return res.status(404).json({ error: "Không tìm thấy sản phẩm" });
      return res.json(fallback);
    }
    res.json(parseProduct(rows[0]));
  } catch (err) {
    const fallback = defaultProducts.find((product) => String(product.id) === String(req.params.id));
    if (!fallback) return res.status(404).json({ error: "Không tìm thấy sản phẩm" });
    return res.json(fallback);
  }
});

// POST /api/products — admin/manager
router.post("/", auth, requireRole("admin", "manager"), async (req, res) => {
  const { name, brand, sku, category, price, sizes, image, info, details, colors, variants } = req.body;
  if (!name || !price || !Number.isFinite(Number(price)) || Number(price) <= 0)
    return res.status(400).json({ error: "Tên và giá sản phẩm không hợp lệ" });
  if (variants !== undefined && hasInvalidVariants(variants))
    return res.status(400).json({ error: "Tồn kho biến thể không hợp lệ" });
  if (req.body.stock !== undefined && !Array.isArray(variants) &&
      (!Number.isInteger(Number(req.body.stock)) || Number(req.body.stock) < 0))
    return res.status(400).json({ error: "Tồn kho không hợp lệ" });
  const totalStock = Array.isArray(variants)
    ? variants.reduce((total, variant) => total + Number(variant.stock), 0)
    : Number(req.body.stock ?? 100);
  try {
    const [rows] = await query(
      `INSERT INTO products (name, brand, sku, category, price, sizes, image, info, details, colors, variants, stock)
       OUTPUT INSERTED.id
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [name, brand ?? null, sku ?? null, category ?? null, price,
       JSON.stringify(sizes ?? []), image ?? null,
       JSON.stringify(info ?? []), JSON.stringify(details ?? []),
       JSON.stringify(colors ?? []), JSON.stringify(variants ?? []), totalStock]
    );
    res.status(201).json({ success: true, id: rows[0].id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/products/:id — admin/manager
router.put("/:id", auth, requireRole("admin", "manager"), async (req, res) => {
  const { name, brand, sku, category, price, sizes, image, info, details, colors, variants } = req.body;
  if (!name || !price || !Number.isFinite(Number(price)) || Number(price) <= 0)
    return res.status(400).json({ error: "Tên và giá sản phẩm không hợp lệ" });
  if (variants !== undefined && hasInvalidVariants(variants))
    return res.status(400).json({ error: "Tồn kho biến thể không hợp lệ" });
  if (req.body.stock !== undefined && !Array.isArray(variants) &&
      (!Number.isInteger(Number(req.body.stock)) || Number(req.body.stock) < 0))
    return res.status(400).json({ error: "Tồn kho không hợp lệ" });
  const totalStock = Array.isArray(variants)
    ? variants.reduce((total, variant) => total + Number(variant.stock), 0)
    : Number(req.body.stock ?? 100);
  try {
    const values = [
      name, brand ?? null, sku ?? null, category ?? null, price,
      JSON.stringify(sizes ?? []), image ?? null,
      JSON.stringify(info ?? []), JSON.stringify(details ?? []),
      JSON.stringify(colors ?? []),
    ];
    if (variants !== undefined || req.body.stock !== undefined) {
      await query(
        `UPDATE products SET name=?, brand=?, sku=?, category=?, price=?,
         sizes=?, image=?, info=?, details=?, colors=?, variants=?, stock=? WHERE id=?`,
        [...values, JSON.stringify(variants ?? []), totalStock, req.params.id]
      );
    } else {
      await query(
        `UPDATE products SET name=?, brand=?, sku=?, category=?, price=?,
         sizes=?, image=?, info=?, details=?, colors=? WHERE id=?`,
        [...values, req.params.id]
      );
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/products/:id — admin only
router.delete("/:id", auth, requireRole("admin"), async (req, res) => {
  try {
    await query("DELETE FROM products WHERE id = ?", [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
