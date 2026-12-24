CREATE DATABASE IF NOT EXISTS product_db
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

USE product_db;

CREATE TABLE IF NOT EXISTS products (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    cost_price DECIMAL(10,2) NULL,
    quantity INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP
);

INSERT INTO products
(name, description, price, cost_price, quantity)
VALUES
(
    'Laptop Dell XPS 13',
    'Laptop mỏng nhẹ cao cấp',
    25000000.00,
    20000000.00,
    10
),
(
    'Điện thoại iPhone 15',
    'Điện thoại flagship Apple',
    22000000.00,
    18000000.00,
    15
);