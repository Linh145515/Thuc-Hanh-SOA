const axios = require('axios');

async function getProduct(productId, authHeader) {
    try {
        const response = await axios.get(
            `${process.env.PRODUCT_SERVICE_URL}/${productId}`,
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
                ? 'Không tìm thấy sản phẩm!'
                : 'Không thể lấy dữ liệu từ Product Service!'
        );

        err.status = [401, 403, 404].includes(status)
            ? status
            : 503;

        throw err;
    }
}

module.exports = { getProduct };