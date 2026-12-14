const db = require('../config/db');

// 1. Lấy danh sách sản phẩm
exports.getAllProducts = async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT * FROM products'
        );

        res.status(200).json({
            message: 'Lấy danh sách thành công!',
            data: rows
        });
    } catch (error) {
        res.status(500).json({
            message: 'Lỗi khi lấy danh sách sản phẩm!'
        });
    }
};

// 2. Lấy sản phẩm theo ID
exports.getProductById = async (req, res) => {
    try {
        const [rows] = await db.execute(
            'SELECT * FROM products WHERE id = ?',
            [req.params.id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                message: 'Không tìm thấy sản phẩm!'
            });
        }

        res.status(200).json({
            message: 'Lấy chi tiết thành công!',
            data: rows[0]
        });
    } catch (error) {
        res.status(500).json({
            message: 'Lỗi khi lấy sản phẩm!'
        });
    }
};

// 3. Thêm sản phẩm
exports.createProduct = async (req, res) => {
    try {
        const {
            name,
            description = '',
            price,
            quantity = 0
        } = req.body;

        if (
            typeof name !== 'string' ||
            !name.trim() ||
            name.length > 255 ||
            typeof price !== 'number' ||
            !Number.isFinite(price) ||
            price < 0 ||
            price > 99999999.99 ||
            !Number.isInteger(quantity) ||
            quantity < 0
        ) {
            return res.status(400).json({
                message: 'Thông tin sản phẩm không hợp lệ!'
            });
        }

        const [result] = await db.execute(
            `INSERT INTO products
            (name, description, price, quantity)
            VALUES (?, ?, ?, ?)`,
            [name, description, price, quantity]
        );

        const [rows] = await db.execute(
            'SELECT * FROM products WHERE id = ?',
            [result.insertId]
        );

        res.status(201).json({
            message: 'Thêm sản phẩm thành công!',
            data: rows[0]
        });
    } catch (error) {
        res.status(500).json({
            message: 'Lỗi khi thêm sản phẩm!'
        });
    }
};

// 4. Cập nhật sản phẩm
exports.updateProduct = async (req, res) => {
    try {
        const id = req.params.id;

        const [rows] = await db.execute(
            'SELECT * FROM products WHERE id = ?',
            [id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                message: 'Không tìm thấy sản phẩm!'
            });
        }

        const oldProduct = rows[0];

        const {
            name = oldProduct.name,
            description = oldProduct.description,
            price = Number(oldProduct.price),
            quantity = oldProduct.quantity
        } = req.body;

        if (
            typeof name !== 'string' ||
            !name.trim() ||
            name.length > 255 ||
            typeof price !== 'number' ||
            !Number.isFinite(price) ||
            price < 0 ||
            price > 99999999.99 ||
            !Number.isInteger(quantity) ||
            quantity < 0
        ) {
            return res.status(400).json({
                message: 'Thông tin sản phẩm không hợp lệ!'
            });
        }

        await db.execute(
            `UPDATE products
             SET name = ?, description = ?,
                 price = ?, quantity = ?
             WHERE id = ?`,
            [name, description, price, quantity, id]
        );

        const [updated] = await db.execute(
            'SELECT * FROM products WHERE id = ?',
            [id]
        );

        res.status(200).json({
            message: 'Cập nhật thành công!',
            data: updated[0]
        });
    } catch (error) {
        res.status(500).json({
            message: 'Lỗi khi cập nhật sản phẩm!'
        });
    }
};

// 5. Xóa sản phẩm
exports.deleteProduct = async (req, res) => {
    try {
        const [result] = await db.execute(
            'DELETE FROM products WHERE id = ?',
            [req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: 'Không tìm thấy sản phẩm!'
            });
        }

        res.status(200).json({
            message: 'Xóa sản phẩm thành công!'
        });
    } catch (error) {
        res.status(500).json({
            message: 'Lỗi khi xóa sản phẩm!'
        });
    }
};