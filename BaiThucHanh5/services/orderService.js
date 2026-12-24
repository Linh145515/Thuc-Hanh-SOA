const axios = require('axios');

async function getOrder(orderId, authHeader) {
    try {
        const response = await axios.get(
            `${process.env.ORDER_SERVICE_URL}/${orderId}`,
            {
                headers: {
                    Authorization: authHeader
                },
                timeout: 5000
            }
        );

        return response.data.data;

    } catch (error) {
        const status = error.response?.status;

        const err = new Error(
            status === 404
                ? 'Không tìm thấy đơn hàng!'
                : 'Không thể lấy dữ liệu từ Order Service!'
        );

        err.status = [401, 403, 404].includes(status)
            ? status
            : 503;

        throw err;
    }
}

module.exports = { getOrder };