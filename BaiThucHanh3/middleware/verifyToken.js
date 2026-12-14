const axios = require('axios');

const verifyToken = async (req, res, next) => {
   
    const authHeader = req.headers.authorization;

    if (!authHeader || !/^Bearer \S+$/i.test(authHeader)) {
        return res.status(401).json({
            message: 'Không tìm thấy Token hợp lệ!'
        });
    }

    try {
        // Gọi dịch vụ xác thực của bài thực hành 2
        const response = await axios.get(
            process.env.AUTH_SERVICE_URL,
            {
                headers: {
                    Authorization: authHeader
                },
                timeout: 5000
            }
        );

        req.user = response.data.userInfo;

        next();

    } catch (error) {

        const status = error.response?.status;

        if (status === 401 || status === 403) {
            return res.status(status).json({
                message: 'Token không hợp lệ hoặc đã hết hạn!'
            });
        }

        return res.status(503).json({
            message: 'Dịch vụ xác thực không khả dụng!'
        });
    }
};

module.exports = verifyToken;