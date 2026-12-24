# BÀI THỰC HÀNH SỐ 6
## Kết nối quy trình và kiểm thử các dịch vụ

### 1. Mục tiêu

- Kết nối các dịch vụ đã xây dựng trong những bài thực hành trước để thực hiện quy trình bán hàng.
- Kiểm thử sự phối hợp giữa các dịch vụ thông qua Postman.
- Kiểm tra tính chính xác của dữ liệu trong MySQL.

### 2. Các dịch vụ sử dụng

| Dịch vụ | Port | Chức năng |
|---|---|---|
| Auth Service | 3000 | Đăng nhập, xác thực JWT |
| Product Service | 3001 | Quản lý sản phẩm và tồn kho |
| Order Service | 3002 | Quản lý đơn hàng và chi tiết đơn hàng |
| Reporting Service | 3003 | Báo cáo và thống kê bán hàng |

### 3. Quy trình nghiệp vụ

1. Đăng nhập và lấy JWT Token.
2. Lấy danh sách sản phẩm.
3. Tạo đơn hàng.
4. Thêm sản phẩm vào đơn hàng.
5. Cập nhật số lượng tồn kho.
6. Giả lập thanh toán và vận chuyển thành công.
7. Cập nhật trạng thái đơn hàng thành `completed`.
8. Tạo báo cáo đơn hàng và báo cáo sản phẩm.
9. Thống kê doanh thu, chi phí và lợi nhuận.
10. Đối chiếu dữ liệu trong MySQL.

### 4. Kết quả kiểm thử

Thông tin đơn hàng:

- Mã đơn hàng: 3.
- Khách hàng: Tran Van B.
- Trạng thái: completed.

| Sản phẩm | Số lượng bán | Tồn kho trước | Tồn kho sau |
|---|---:|---:|---:|
| Laptop Dell XPS 13 | 2 | 10 | 8 |
| iPhone 15 | 1 | 15 | 14 |

Kết quả kinh doanh theo dữ liệu kiểm thử:

| Chỉ tiêu | Giá trị (VNĐ) |
|---|---:|
| Tổng doanh thu | 72.000.000 |
| Tổng chi phí | 58.000.000 |
| Tổng lợi nhuận | 14.000.000 |

Các API trong quy trình đã được kiểm thử thành công bằng Postman. Các truy vấn đối chiếu dữ liệu MySQL được thực thi thành công.

### 5. Hướng dẫn kiểm thử

- Khởi động MySQL và bốn dịch vụ từ bài thực hành 2 đến bài thực hành 5.
- Import file `SOA_Lab6.postman_collection.json` vào Postman.
- Đăng nhập và thiết lập biến `token`.
- Thực hiện các API theo trình tự nghiệp vụ.
- Điều chỉnh ID và số lượng tồn kho theo dữ liệu thực tế trước khi kiểm thử lại.

Không chạy toàn bộ Collection với dữ liệu cố định nếu chưa kiểm tra trạng thái hiện tại của hệ thống.

### 6. Kết luận

Bài thực hành đã kết nối thành công các dịch vụ theo kiến trúc hướng dịch vụ (SOA), thực hiện quy trình bán hàng từ xác thực, quản lý sản phẩm, xử lý đơn hàng đến báo cáo thống kê.

Quy trình được điều phối và kiểm thử thông qua Postman. Thanh toán và vận chuyển được giả lập; chưa triển khai giao diện client hoặc cơ chế điều phối tự động.