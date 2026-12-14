require('dotenv').config();

const express = require('express');
const productRoutes = require('./routes/product');
const db = require('./config/db');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(express.json());

app.use('/products', productRoutes);

async function startServer() {
    try {
        await db.query('SELECT 1');

        console.log('Kết nối MySQL thành công!');

        app.listen(PORT, () => {
            console.log(
                `Product Service đang chạy tại: http://localhost:${PORT}`
            );
        });

    } catch (error) {
        console.error('Lỗi kết nối MySQL:', error.message);
        process.exit(1);
    }
}

startServer();