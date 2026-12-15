require('dotenv').config();

const express = require('express');
const db = require('./config/db');

const app = express();
const PORT = process.env.PORT || 3002;

app.use(express.json());

const orderRoutes = require('./routes/order');
const orderItemRoutes = require('./routes/orderItem');

app.use('/orders', orderRoutes);
app.use('/order_items', orderItemRoutes);

app.get('/', (req, res) => {
    res.json({
        message: 'Order Service đang hoạt động!'
    });
});

async function startServer() {
    try {
        await db.query('SELECT 1');

        console.log('Kết nối MySQL thành công!');

        const server = app.listen(PORT, () => {
            console.log(
                `Order Service đang chạy tại: http://localhost:${PORT}`
            );
        });

        server.on('error', (error) => {
            console.error('Lỗi khởi động server:', error.message);
            process.exit(1);
        });

    } catch (error) {
        console.error('Lỗi kết nối MySQL:', error.message);
        process.exit(1);
    }
}

startServer();