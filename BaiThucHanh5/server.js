require('dotenv').config();

const express = require('express');
const db = require('./config/db');

const orderReportRoutes = require('./routes/orderReport');
const productReportRoutes = require('./routes/productReport');

const app = express();
const PORT = process.env.PORT || 3003;

app.use(express.json());

app.use('/reports/orders', orderReportRoutes);
app.use('/reports/products', productReportRoutes);

app.get('/', (req, res) => {
    res.json({
        message: 'Reporting Service đang hoạt động!'
    });
});

async function startServer() {
    try {
        await db.query('SELECT 1');

        console.log('Kết nối MySQL thành công!');

        app.listen(PORT, () => {
            console.log(
                `Reporting Service đang chạy tại: http://localhost:${PORT}`
            );
        });

    } catch (error) {
        console.error('Lỗi khởi động:', error.message);
        process.exit(1);
    }
}

startServer();