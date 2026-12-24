const db = require('../config/db');
const { getProduct } = require('../services/productService');
const { getOrder } = require('../services/orderService');

// 1. Lấy danh sách báo cáo sản phẩm
exports.getAll = async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT * FROM product_reports'
        );
        res.json({ data: rows });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// 2. Lấy chi tiết báo cáo sản phẩm
exports.getById = async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT * FROM product_reports WHERE id = ?',
            [req.params.id]
        );

        if (!rows.length) {
            return res.status(404).json({
                message: 'Không tìm thấy báo cáo!'
            });
        }

        res.json({ data: rows[0] });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Cập nhật tổng tiền báo cáo đơn hàng
async function updateTotal(conn, reportId) {
    await conn.query(`
        UPDATE orders_reports
        SET total_revenue = (
            SELECT COALESCE(SUM(revenue), 0)
            FROM product_reports WHERE order_report_id = ?
        ),
        total_cost = (
            SELECT COALESCE(SUM(cost), 0)
            FROM product_reports WHERE order_report_id = ?
        ),
        total_profit = (
            SELECT COALESCE(SUM(profit), 0)
            FROM product_reports WHERE order_report_id = ?
        )
        WHERE id = ?
    `, [reportId, reportId, reportId, reportId]);
}

// 3. Tạo báo cáo sản phẩm
exports.create = async (req, res) => {
    let conn;

    try {
        const { order_report_id, product_id } = req.body;
        const token = req.headers.authorization;

        conn = await db.getConnection();
        await conn.beginTransaction();

        const [reports] = await conn.query(
            'SELECT * FROM orders_reports WHERE id = ? FOR UPDATE',
            [order_report_id]
        );

        if (!reports.length) {
            throw Object.assign(
                new Error('Không tìm thấy báo cáo đơn hàng!'),
                { status: 404 }
            );
        }

        const order = await getOrder(reports[0].order_id, token);
        const product = await getProduct(product_id, token);

        if (!order || order.status !== 'completed' ||
            !product || product.cost_price == null) {
            throw Object.assign(
                new Error('Dữ liệu đơn hàng hoặc giá nhập không hợp lệ!'),
                { status: 400 }
            );
        }

        const items = order.items.filter(
            item => Number(item.product_id) === Number(product_id)
        );

        if (!items.length) {
            throw Object.assign(
                new Error('Sản phẩm không thuộc đơn hàng!'),
                { status: 400 }
            );
        }

        const quantity = items.reduce(
            (sum, item) => sum + Number(item.quantity), 0
        );

        const revenue = items.reduce(
            (sum, item) => sum +
                Math.round(Number(item.unit_price) * 100) *
                Number(item.quantity), 0
        );

        const cost = quantity *
            Math.round(Number(product.cost_price) * 100);

        const [result] = await conn.query(`
            INSERT INTO product_reports
            (order_report_id, product_id, total_sold,
             stock_quantity, revenue, cost, profit)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `, [
            order_report_id, product_id, quantity,
            product.quantity, revenue / 100,
            cost / 100, (revenue - cost) / 100
        ]);

        await updateTotal(conn, order_report_id);
        await conn.commit();

        res.status(201).json({
            message: 'Tạo báo cáo sản phẩm thành công!',
            id: result.insertId
        });

    } catch (error) {
        if (conn) await conn.rollback();

        res.status(
            error.code === 'ER_DUP_ENTRY' ? 409 : error.status || 500
        ).json({
            message: error.code === 'ER_DUP_ENTRY'
                ? 'Sản phẩm đã có báo cáo!'
                : error.message
        });
    } finally {
        if (conn) conn.release();
    }
};

// 4. Xóa báo cáo sản phẩm
exports.remove = async (req, res) => {
    let conn;

    try {
        conn = await db.getConnection();
        await conn.beginTransaction();

        const [rows] = await conn.query(
            'SELECT * FROM product_reports WHERE id = ?',
            [req.params.id]
        );

        if (!rows.length) {
            await conn.rollback();
            return res.status(404).json({
                message: 'Không tìm thấy báo cáo!'
            });
        }

        const reportId = rows[0].order_report_id;

        await conn.query(
            'SELECT id FROM orders_reports WHERE id = ? FOR UPDATE',
            [reportId]
        );

        await conn.query(
            'DELETE FROM product_reports WHERE id = ?',
            [req.params.id]
        );

        await updateTotal(conn, reportId);
        await conn.commit();

        res.json({
            message: 'Xóa báo cáo sản phẩm thành công!'
        });

    } catch (error) {
        if (conn) await conn.rollback();
        res.status(500).json({ message: error.message });
    } finally {
        if (conn) conn.release();
    }
};