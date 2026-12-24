const db = require('../config/db');
const { getProduct } = require('../services/productService');
const { getOrder } = require('../services/orderService');

// 1. Lấy danh sách báo cáo đơn hàng
exports.getAll = async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT * FROM orders_reports'
        );
        res.json({ data: rows });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// 2. Lấy chi tiết báo cáo đơn hàng
exports.getById = async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT * FROM orders_reports WHERE id = ?',
            [req.params.id]
        );

        if (!rows.length) {
            return res.status(404).json({
                message: 'Không tìm thấy báo cáo!'
            });
        }

        const [products] = await db.query(
            'SELECT * FROM product_reports WHERE order_report_id = ?',
            [req.params.id]
        );

        res.json({
            data: { ...rows[0], products }
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// 3. Tạo báo cáo đơn hàng
exports.create = async (req, res) => {
    let conn;

    try {
        const orderId = Number(req.body.order_id);
        const token = req.headers.authorization;

        if (!Number.isInteger(orderId) || orderId <= 0) {
            return res.status(400).json({
                message: 'order_id không hợp lệ!'
            });
        }

        const order = await getOrder(orderId, token);

        if (!order || order.status !== 'completed' ||
            !Array.isArray(order.items) || !order.items.length) {
            return res.status(400).json({
                message: 'Đơn hàng chưa hoàn thành hoặc không có sản phẩm!'
            });
        }

        let totalRevenue = 0;
        let totalCost = 0;
        const reports = new Map();

        for (const item of order.items) {
            const product = await getProduct(item.product_id, token);

            if (!product || product.cost_price == null) {
                return res.status(400).json({
                    message: 'Sản phẩm chưa có giá nhập!'
                });
            }

            const quantity = Number(item.quantity);
            const revenue = Math.round(Number(item.unit_price) * 100) * quantity;
            const cost = Math.round(Number(product.cost_price) * 100) * quantity;

            totalRevenue += revenue;
            totalCost += cost;

            const report = reports.get(item.product_id) || {
                product_id: item.product_id,
                stock: product.quantity,
                quantity: 0,
                revenue: 0,
                cost: 0
            };

            report.quantity += quantity;
            report.revenue += revenue;
            report.cost += cost;

            reports.set(item.product_id, report);
        }

        conn = await db.getConnection();
        await conn.beginTransaction();

        const [result] = await conn.query(
            `INSERT INTO orders_reports
            (order_id, total_revenue, total_cost, total_profit)
            VALUES (?, ?, ?, ?)`,
            [
                orderId,
                totalRevenue / 100,
                totalCost / 100,
                (totalRevenue - totalCost) / 100
            ]
        );

        for (const report of reports.values()) {
            await conn.query(
                `INSERT INTO product_reports
                (order_report_id, product_id, total_sold,
                 stock_quantity, revenue, cost, profit)
                VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [
                    result.insertId,
                    report.product_id,
                    report.quantity,
                    report.stock,
                    report.revenue / 100,
                    report.cost / 100,
                    (report.revenue - report.cost) / 100
                ]
            );
        }

        await conn.commit();

        res.status(201).json({
            message: 'Tạo báo cáo thành công!',
            data: {
                id: result.insertId,
                order_id: orderId,
                total_revenue: totalRevenue / 100,
                total_cost: totalCost / 100,
                total_profit: (totalRevenue - totalCost) / 100
            }
        });

    } catch (error) {
        if (conn) await conn.rollback();

        res.status(
            error.code === 'ER_DUP_ENTRY' ? 409 : error.status || 500
        ).json({
            message: error.code === 'ER_DUP_ENTRY'
                ? 'Đơn hàng đã có báo cáo!'
                : error.message
        });
    } finally {
        if (conn) conn.release();
    }
};

// 4. Xóa báo cáo đơn hàng
exports.remove = async (req, res) => {
    try {
        const [result] = await db.query(
            'DELETE FROM orders_reports WHERE id = ?',
            [req.params.id]
        );

        if (!result.affectedRows) {
            return res.status(404).json({
                message: 'Không tìm thấy báo cáo!'
            });
        }

        res.json({ message: 'Xóa báo cáo thành công!' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};