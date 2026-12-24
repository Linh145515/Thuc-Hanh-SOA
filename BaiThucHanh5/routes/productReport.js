const express = require('express');
const router = express.Router();

const controller = require('../controllers/productReportController');
const verifyToken = require('../middleware/verifyToken');

router.use(verifyToken);

router.get('/', controller.getAll);
router.get('/:id', controller.getById);
router.post('/', controller.create);
router.delete('/:id', controller.remove);

module.exports = router;