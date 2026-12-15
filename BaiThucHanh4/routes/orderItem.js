const express = require('express');
const router = express.Router();

const verifyToken = require('../middleware/verifyToken');
const controller = require('../controllers/orderItemController');

router.use(verifyToken);

router.get('/', controller.getAllOrderItems);
router.get('/:id', controller.getOrderItemById);
router.post('/', controller.createOrderItem);
router.put('/:id', controller.updateOrderItem);
router.delete('/:id', controller.deleteOrderItem);

module.exports = router;