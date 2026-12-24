CREATE DATABASE IF NOT EXISTS report_db
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

USE report_db;

CREATE TABLE IF NOT EXISTS orders_reports (
    id INT PRIMARY KEY AUTO_INCREMENT,
    order_id INT NOT NULL UNIQUE,
    total_revenue DECIMAL(10,2) NOT NULL DEFAULT 0,
    total_cost DECIMAL(10,2) NOT NULL DEFAULT 0,
    total_profit DECIMAL(10,2) NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS product_reports (
    id INT PRIMARY KEY AUTO_INCREMENT,
    order_report_id INT NOT NULL,
    product_id INT NOT NULL,
    total_sold INT NOT NULL DEFAULT 0,
    stock_quantity INT NOT NULL DEFAULT 0,
    revenue DECIMAL(10,2) NOT NULL DEFAULT 0,
    cost DECIMAL(10,2) NOT NULL DEFAULT 0,
    profit DECIMAL(10,2) NOT NULL DEFAULT 0,

    FOREIGN KEY (order_report_id)
        REFERENCES orders_reports(id)
        ON DELETE CASCADE,

    UNIQUE (order_report_id, product_id)
);

SHOW TABLES;