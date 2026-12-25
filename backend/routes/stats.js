const express = require("express");
const router = express.Router();
const { query } = require("../db");
const auth = require("../middleware/auth");

// Chỉ admin và manager mới xem được thống kê
function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role))
      return res.status(403).json({ error: "Không có quyền truy cập" });
    next();
  };
}

// GET /api/stats/summary — tổng quan
router.get("/summary", auth, requireRole("admin", "manager"), async (req, res) => {
  try {
    const [rows] = await query("SELECT * FROM vw_dashboard_summary");
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/stats/top-products — sản phẩm bán chạy
router.get("/top-products", auth, requireRole("admin", "manager"), async (req, res) => {
  try {
    const [rows] = await query("SELECT * FROM vw_top_products");
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/stats/revenue — doanh thu theo tháng
router.get("/revenue", auth, requireRole("admin", "manager"), async (req, res) => {
  try {
    const [rows] = await query(
      "SELECT * FROM vw_revenue_by_month ORDER BY year DESC, month DESC"
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/stats/revenue-by-brand
router.get("/revenue-by-brand", auth, requireRole("admin", "manager"), async (_req, res) => {
  try {
    const [rows] = await query(
      `SELECT COALESCE(NULLIF(LTRIM(RTRIM(p.brand)), ''), N'Chưa phân loại') AS brand,
              SUM(COALESCE(oi.price, 0) * oi.quantity) AS revenue,
              SUM(oi.quantity) AS total_sold
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       JOIN products p ON p.id = oi.product_id
       WHERE o.status = 'done'
       GROUP BY COALESCE(NULLIF(LTRIM(RTRIM(p.brand)), ''), N'Chưa phân loại')
       ORDER BY revenue DESC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/stats/revenue-by-day
router.get("/revenue-by-day", auth, requireRole("admin", "manager"), async (_req, res) => {
  try {
    const [rows] = await query(
      `SELECT CONVERT(varchar(10), CONVERT(date, created_at), 23) AS date,
              SUM(total_amount) AS revenue,
              COUNT_BIG(*) AS total_orders
       FROM orders
       WHERE status = 'done' AND created_at >= DATEADD(day, -13, CONVERT(date, GETDATE()))
       GROUP BY CONVERT(date, created_at)
       ORDER BY CONVERT(date, created_at)`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
