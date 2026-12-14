const express = require('express');
const router = express.Router();

const verifyToken = require('../middleware/verifyToken');
const productController = require('../controllers/productController');

// Xác thực trước khi truy cập các API
router.use(verifyToken);

// Khai báo các API CRUD
router.get('/', productController.getAllProducts);

router.get('/:id', productController.getProductById);

router.post('/', productController.createProduct);

router.put('/:id', productController.updateProduct);

router.delete('/:id', productController.deleteProduct);

module.exports = router;