
const db = require('../config/db');
const { checkStock } = require('../services/productService');

// Tạo lỗi nghiệp vụ
function createError(message, status = 400) {
    const error = new Error(message);
    error.status = status;
    return error;
}

// Kiểm tra số nguyên dương
function isPositiveInteger(value) {
    return Number.isInteger(value)
        && value > 0
        && value <= 2147483647;
}

// Xử lý lỗi
function handleError(res, error) {
    console.error(error.message);

    return res.status(error.status || 500).json({
        message: error.status
            ? error.message
            : 'Lỗi xử lý chi tiết đơn hàng!'
    });
}

// Thực hiện Transaction
async function transaction(callback) {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        const result = await callback(connection);

        await connection.commit();
        return result;

    } catch (error) {
        await connection.rollback();
        throw error;

    } finally {
        connection.release();
    }
}

// Kiểm tra đơn hàng tồn tại và khóa bản ghi
async function lockOrder(connection, orderId) {
    const [rows] = await connection.query(
        'SELECT * FROM orders WHERE id = ? FOR UPDATE',
        [orderId]
    );

    if (rows.length === 0) {
        throw createError('Không tìm thấy đơn hàng!', 404);
    }
}

// Tính lại tổng tiền đơn hàng
async function updateTotal(connection, orderId) {
    await connection.query(
        `UPDATE orders
         SET total_amount = (
             SELECT COALESCE(SUM(total_price), 0)
             FROM order_items
             WHERE order_id = ?
         )
         WHERE id = ?`,
        [orderId, orderId]
    );
}

// Kiểm tra tổng số lượng cùng sản phẩm trong đơn
async function validateStock(
    connection, orderId, productId,
    quantity, authHeader, excludedId = 0
) {
    const [rows] = await connection.query(
        `SELECT COALESCE(SUM(quantity), 0) AS total
         FROM order_items
         WHERE order_id = ?
         AND product_id = ?
         AND id <> ?`,
        [orderId, productId, excludedId]
    );

    const totalQuantity = Number(rows[0].total) + quantity;

    return checkStock(
        productId,
        totalQuantity,
        authHeader
    );
}

// GET /order_items
exports.getAllOrderItems = async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT * FROM order_items ORDER BY id DESC'
        );

        res.status(200).json({
            message: 'Lấy danh sách chi tiết đơn hàng thành công!',
            data: rows
        });

    } catch (error) {
        handleError(res, error);
    }
};

// GET /order_items/:id
exports.getOrderItemById = async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT * FROM order_items WHERE id = ?',
            [req.params.id]
        );

        if (rows.length === 0) {
            throw createError(
                'Không tìm thấy chi tiết đơn hàng!', 404
            );
        }

        res.status(200).json({
            message: 'Lấy chi tiết đơn hàng thành công!',
            data: rows[0]
        });

    } catch (error) {
        handleError(res, error);
    }
};

// POST /order_items
exports.createOrderItem = async (req, res) => {
    try {
        const { order_id, product_id, quantity } = req.body;

        if (
            !isPositiveInteger(order_id) ||
            !isPositiveInteger(product_id) ||
            !isPositiveInteger(quantity)
        ) {
            throw createError('Dữ liệu không hợp lệ!');
        }

        const itemId = await transaction(async connection => {
            await lockOrder(connection, order_id);

            const product = await validateStock(
                connection,
                order_id,
                product_id,
                quantity,
                req.headers.authorization
            );

            const unitPrice = Number(product.price);
            const totalPrice = (unitPrice * quantity).toFixed(2);

            const [result] = await connection.query(
                `INSERT INTO order_items
                 (order_id, product_id, product_name,
                  quantity, unit_price, total_price)
                 VALUES (?, ?, ?, ?, ?, ?)`,
                [
                    order_id,
                    product_id,
                    product.name,
                    quantity,
                    unitPrice,
                    totalPrice
                ]
            );

            await updateTotal(connection, order_id);

            return result.insertId;
        });

        res.status(201).json({
            message: 'Thêm chi tiết đơn hàng thành công!',
            id: itemId
        });

    } catch (error) {
        handleError(res, error);
    }
};

// PUT /order_items/:id
exports.updateOrderItem = async (req, res) => {
    try {
        const { quantity } = req.body;
        const id = req.params.id;

        if (!isPositiveInteger(quantity)) {
            throw createError('Số lượng không hợp lệ!');
        }

        await transaction(async connection => {
            const [initial] = await connection.query(
                'SELECT order_id FROM order_items WHERE id = ?',
                [id]
            );

            if (initial.length === 0) {
                throw createError(
                    'Không tìm thấy chi tiết đơn hàng!', 404
                );
            }

            await lockOrder(connection, initial[0].order_id);

            const [rows] = await connection.query(
                'SELECT * FROM order_items WHERE id = ? FOR UPDATE',
                [id]
            );

            if (rows.length === 0) {
                throw createError(
                    'Không tìm thấy chi tiết đơn hàng!', 404
                );
            }

            const item = rows[0];

            await validateStock(
                connection,
                item.order_id,
                item.product_id,
                quantity,
                req.headers.authorization,
                id
            );

            const totalPrice = (
                Number(item.unit_price) * quantity
            ).toFixed(2);

            await connection.query(
                `UPDATE order_items
                 SET quantity = ?, total_price = ?
                 WHERE id = ?`,
                [quantity, totalPrice, id]
            );

            await updateTotal(connection, item.order_id);
        });

        res.status(200).json({
            message: 'Cập nhật chi tiết đơn hàng thành công!'
        });

    } catch (error) {
        handleError(res, error);
    }
};

// DELETE /order_items/:id
exports.deleteOrderItem = async (req, res) => {
    try {
        const id = req.params.id;

        await transaction(async connection => {
            const [rows] = await connection.query(
                'SELECT order_id FROM order_items WHERE id = ?',
                [id]
            );

            if (rows.length === 0) {
                throw createError(
                    'Không tìm thấy chi tiết đơn hàng!', 404
                );
            }

            const orderId = rows[0].order_id;

            await lockOrder(connection, orderId);

            const [result] = await connection.query(
                'DELETE FROM order_items WHERE id = ?',
                [id]
            );

            if (result.affectedRows === 0) {
                throw createError(
                    'Không tìm thấy chi tiết đơn hàng!', 404
                );
            }

            await updateTotal(connection, orderId);
        });

        res.status(200).json({
            message: 'Xóa chi tiết đơn hàng thành công!'
        });

    } catch (error) {
        handleError(res, error);
    }
};
