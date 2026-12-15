
const db = require('../config/db');
const { checkStock } = require('../services/productService');

// GET /orders
exports.getAllOrders = async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT * FROM orders ORDER BY id DESC'
        );

        res.status(200).json({
            message: 'Lấy danh sách đơn hàng thành công!',
            data: rows
        });
    } catch (error) {
        res.status(500).json({
            message: 'Lỗi lấy danh sách đơn hàng!'
        });
    }
};

// GET /orders/:id
exports.getOrderById = async (req, res) => {
    try {
        const [orders] = await db.query(
            'SELECT * FROM orders WHERE id = ?',
            [req.params.id]
        );

        if (orders.length === 0) {
            return res.status(404).json({
                message: 'Không tìm thấy đơn hàng!'
            });
        }

        const [items] = await db.query(
            'SELECT * FROM order_items WHERE order_id = ?',
            [req.params.id]
        );

        res.status(200).json({
            message: 'Lấy chi tiết đơn hàng thành công!',
            data: {
                ...orders[0],
                items
            }
        });
    } catch (error) {
        res.status(500).json({
            message: 'Lỗi lấy chi tiết đơn hàng!'
        });
    }
};

// POST /orders
exports.createOrder = async (req, res) => {
    const { customer_name, customer_email, items } = req.body;
    let connection;

    try {
        if (
            typeof customer_name !== 'string' ||
            !customer_name.trim() ||
            typeof customer_email !== 'string' ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer_email) ||
            !Array.isArray(items) ||
            items.length === 0
        ) {
            return res.status(400).json({
                message: 'Thông tin đơn hàng không hợp lệ!'
            });
        }

        const quantities = new Map();

        // Gộp số lượng nếu sản phẩm xuất hiện nhiều lần
        for (const item of items) {
            if (
                !item ||
                !Number.isInteger(item.product_id) ||
                item.product_id <= 0 ||
                !Number.isInteger(item.quantity) ||
                item.quantity <= 0
            ) {
                return res.status(400).json({
                    message: 'Sản phẩm hoặc số lượng không hợp lệ!'
                });
            }

            quantities.set(
                item.product_id,
                (quantities.get(item.product_id) || 0)
                    + item.quantity
            );
        }

        let totalCents = 0;
        const orderItems = [];

        // Kiểm tra tồn kho qua Product Service
        for (const [productId, quantity] of quantities) {
            const product = await checkStock(
                productId,
                quantity,
                req.headers.authorization
            );

            const unitCents = Math.round(
                Number(product.price) * 100
            );

            const itemCents = unitCents * quantity;

            totalCents += itemCents;

            if (
                !Number.isSafeInteger(totalCents) ||
                totalCents > 9999999999 ||
                unitCents < 0
            ) {
                return res.status(400).json({
                    message: 'Giá trị đơn hàng không hợp lệ!'
                });
            }

            orderItems.push({
                product_id: productId,
                product_name: product.name,
                quantity,
                unit_price: (unitCents / 100).toFixed(2),
                total_price: (itemCents / 100).toFixed(2)
            });
        }

        const totalAmount = (totalCents / 100).toFixed(2);

        // Bắt đầu Transaction
        connection = await db.getConnection();
        await connection.beginTransaction();

        const [result] = await connection.query(
            `INSERT INTO orders
            (customer_name, customer_email, total_amount, status)
            VALUES (?, ?, ?, ?)`,
            [
                customer_name,
                customer_email,
                totalAmount,
                'pending'
            ]
        );

        const orderId = result.insertId;

        // Lưu từng chi tiết đơn hàng
        for (const item of orderItems) {
            await connection.query(
                `INSERT INTO order_items
                (order_id, product_id, product_name,
                 quantity, unit_price, total_price)
                VALUES (?, ?, ?, ?, ?, ?)`,
                [
                    orderId,
                    item.product_id,
                    item.product_name,
                    item.quantity,
                    item.unit_price,
                    item.total_price
                ]
            );
        }

        await connection.commit();

        res.status(201).json({
            message: 'Tạo đơn hàng thành công!',
            data: {
                id: orderId,
                customer_name,
                customer_email,
                total_amount: totalAmount,
                status: 'pending',
                items: orderItems
            }
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        res.status(error.status || 500).json({
            message: error.status
                ? error.message
                : 'Lỗi tạo đơn hàng!'
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
};

// PUT /orders/:id
exports.updateOrder = async (req, res) => {
    try {
        const { status } = req.body;

        const validStatuses = [
            'pending',
            'completed',
            'cancelled'
        ];

        if (!validStatuses.includes(status)) {
            return res.status(400).json({
                message: 'Trạng thái đơn hàng không hợp lệ!'
            });
        }

        const [result] = await db.query(
            'UPDATE orders SET status = ? WHERE id = ?',
            [status, req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: 'Không tìm thấy đơn hàng!'
            });
        }

        res.status(200).json({
            message: 'Cập nhật trạng thái thành công!'
        });

    } catch (error) {
        res.status(500).json({
            message: 'Lỗi cập nhật đơn hàng!'
        });
    }
};

// DELETE /orders/:id
exports.deleteOrder = async (req, res) => {
    try {
        const [result] = await db.query(
            'DELETE FROM orders WHERE id = ?',
            [req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: 'Không tìm thấy đơn hàng!'
            });
        }

        res.status(200).json({
            message: 'Xóa đơn hàng thành công!'
        });

    } catch (error) {
        res.status(500).json({
            message: 'Lỗi xóa đơn hàng!'
        });
    }
};
