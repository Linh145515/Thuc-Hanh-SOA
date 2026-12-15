const axios = require('axios');

// Lấy thông tin sản phẩm từ Product Service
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

        if (status === 404) {
            const err = new Error(
                `Không tìm thấy sản phẩm ID ${productId}!`
            );
            err.status = 404;
            throw err;
        }

        if (status === 401 || status === 403) {
            const err = new Error(
                'Token không hợp lệ hoặc đã hết hạn!'
            );
            err.status = status;
            throw err;
        }

        const err = new Error(
            'Dịch vụ sản phẩm không khả dụng!'
        );
        err.status = 503;
        throw err;
    }
}

// Kiểm tra số lượng tồn kho
async function checkStock(productId, quantity, authHeader) {
    const product = await getProduct(productId, authHeader);

    if (product.quantity < quantity) {
        const error = new Error(
            `Sản phẩm ${product.name} không đủ tồn kho!`
        );
        error.status = 400;
        throw error;
    }

    return product;
}

module.exports = {
    getProduct,
    checkStock
};