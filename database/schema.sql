-- ========================================================
-- TOKOKU FOOD E-COMMERCE DATABASE SCHEMA (MySQL / phpMyAdmin)
-- Mata Kuliah: Cloud Computing
-- ========================================================

CREATE DATABASE IF NOT EXISTS `tokoku_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `tokoku_db`;

-- 1. TABEL PENGGUNA (USERS)
CREATE TABLE IF NOT EXISTS `users` (
    `id` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `name` VARCHAR(150) NOT NULL,
    `email` VARCHAR(150) NOT NULL UNIQUE,
    `password` VARCHAR(255) NOT NULL,
    `role` ENUM('admin', 'customer') DEFAULT 'customer',
    `phone` VARCHAR(20),
    `avatar` VARCHAR(255),
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. TABEL ALAMAT PENGGUNA (USER ADDRESSES)
CREATE TABLE IF NOT EXISTS `user_addresses` (
    `id` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `user_id` BIGINT UNSIGNED NOT NULL,
    `label` VARCHAR(50) DEFAULT 'Rumah',
    `recipient_name` VARCHAR(150) NOT NULL,
    `phone` VARCHAR(20) NOT NULL,
    `full_address` TEXT NOT NULL,
    `is_default` BOOLEAN DEFAULT FALSE,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_addresses_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 3. TABEL KATEGORI MENU (CATEGORIES)
CREATE TABLE IF NOT EXISTS `categories` (
    `id` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `name` VARCHAR(100) NOT NULL,
    `slug` VARCHAR(120) NOT NULL UNIQUE,
    `description` VARCHAR(255),
    `image_url` VARCHAR(255),
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 4. TABEL MENU MAKANAN & MINUMAN (PRODUCTS)
CREATE TABLE IF NOT EXISTS `products` (
    `id` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `category_id` BIGINT UNSIGNED NOT NULL,
    `name` VARCHAR(200) NOT NULL,
    `slug` VARCHAR(220) NOT NULL UNIQUE,
    `description` TEXT,
    `base_price` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    `discount_percent` INT UNSIGNED DEFAULT 0,
    `stock` INT NOT NULL DEFAULT 0,
    `sold` INT UNSIGNED DEFAULT 0,
    `rating` DECIMAL(2,1) DEFAULT 5.0,
    `reviews_count` INT UNSIGNED DEFAULT 0,
    `image_url` VARCHAR(255) DEFAULT '/assets/menu-ayam.png',
    `status` ENUM('active', 'inactive') DEFAULT 'active',
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT `fk_products_category` FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 5. TABEL KUPON / VOUCHER DISKON (COUPONS)
CREATE TABLE IF NOT EXISTS `coupons` (
    `id` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `code` VARCHAR(50) NOT NULL UNIQUE,
    `min_purchase` DECIMAL(12,2) DEFAULT 0.00,
    `discount_amount` DECIMAL(12,2) DEFAULT 0.00,
    `free_shipping` BOOLEAN DEFAULT FALSE,
    `is_active` BOOLEAN DEFAULT TRUE,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 6. TABEL TRANSAKSI / PESANAN (ORDERS)
CREATE TABLE IF NOT EXISTS `orders` (
    `id` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `order_number` VARCHAR(50) NOT NULL UNIQUE,
    `user_id` BIGINT UNSIGNED NOT NULL,
    `address_id` BIGINT UNSIGNED NULL,
    `coupon_id` BIGINT UNSIGNED NULL,
    `subtotal` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    `discount_amount` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    `shipping_fee` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    `service_fee` DECIMAL(12,2) NOT NULL DEFAULT 2000.00,
    `total_amount` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    `payment_method` VARCHAR(100) DEFAULT 'GoPay / Midtrans',
    `payment_status` ENUM('unpaid', 'paid', 'failed') DEFAULT 'unpaid',
    `shipping_status` ENUM('pending', 'processing', 'shipped', 'delivered', 'cancelled') DEFAULT 'pending',
    `kitchen_status` ENUM('Baru', 'Dimasak', 'Siap') DEFAULT 'Baru',
    `notes` TEXT,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT `fk_orders_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT,
    CONSTRAINT `fk_orders_address` FOREIGN KEY (`address_id`) REFERENCES `user_addresses`(`id`) ON DELETE SET NULL,
    CONSTRAINT `fk_orders_coupon` FOREIGN KEY (`coupon_id`) REFERENCES `coupons`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 7. TABEL RINCIAN ITEM PESANAN (ORDER ITEMS)
CREATE TABLE IF NOT EXISTS `order_items` (
    `id` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `order_id` BIGINT UNSIGNED NOT NULL,
    `product_id` BIGINT UNSIGNED NULL,
    `product_name` VARCHAR(200) NOT NULL,
    `price` DECIMAL(12,2) NOT NULL,
    `qty` INT NOT NULL DEFAULT 1,
    `subtotal` DECIMAL(12,2) NOT NULL,
    `notes` VARCHAR(255),
    CONSTRAINT `fk_order_items_order` FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_order_items_product` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ========================================================
-- DATA SEEDER AWAL (Data Standar TokoKu Food)
-- ========================================================

-- Users
INSERT INTO `users` (`id`, `name`, `email`, `password`, `role`, `phone`) VALUES
(1, 'Super Admin TokoKu', 'admin@ecommerce.com', '$2y$10$e0MYzXyjpJS7Pd0RVvHwHeuYQ7WqfRz6Z5K8J9H3E1Q9W7E5R3T1Y', 'admin', '081234567890'),
(2, 'Budi Santoso', 'budi.santoso@email.com', '$2y$10$e0MYzXyjpJS7Pd0RVvHwHeuYQ7WqfRz6Z5K8J9H3E1Q9W7E5R3T1Y', 'customer', '081234567890'),
(3, 'Siti Rahma', 'siti.rahma@email.com', '$2y$10$e0MYzXyjpJS7Pd0RVvHwHeuYQ7WqfRz6Z5K8J9H3E1Q9W7E5R3T1Y', 'customer', '085712348899');

-- Addresses
INSERT INTO `user_addresses` (`id`, `user_id`, `label`, `recipient_name`, `phone`, `full_address`, `is_default`) VALUES
(1, 2, 'Kantor', 'Budi Santoso', '081234567890', 'Jl. Sudirman No. 45, Jakarta Pusat', TRUE),
(2, 3, 'Rumah', 'Siti Rahma', '085712348899', 'Komplek Melati Indah B4/12, Bandung', TRUE);

-- Categories
INSERT INTO `categories` (`id`, `name`, `slug`, `description`, `image_url`) VALUES
(1, 'Nasi & Olahan Ayam', 'nasi-ayam', 'Menu olahan nasi dan ayam lezat berempah', '/assets/cat-nasi.jpg'),
(2, 'Aneka Mie & Bakso', 'mie-bakso', 'Mie kenyal dan bakso daging sapi pilihan', '/assets/cat-mie.jpg'),
(3, 'Burger & Fast Food', 'burger-fast-food', 'Burger daging tebal dengan saus istimewa', '/assets/cat-burger.jpg'),
(4, 'Kopi & Minuman', 'kopi-minuman', 'Minuman dingin dan kopi susu kekinian', '/assets/cat-kopi.jpg'),
(5, 'Cemilan & Snack', 'cemilan-snack', 'Kudapan gurih teman bersantai', '/assets/cat-cemilan.jpg'),
(6, 'Dessert Manis', 'dessert-manis', 'Kue, puding dan hidangan penutup', '/assets/cat-dessert.jpg');

-- Products
INSERT INTO `products` (`id`, `category_id`, `name`, `slug`, `description`, `base_price`, `discount_percent`, `stock`, `sold`, `image_url`, `status`) VALUES
(1, 1, 'Ayam Bakar Madu Komplit', 'ayam-bakar-madu-komplit', 'Ayam bakar bumbu madu gurih manis disajikan lengkap dengan sambal dan lalapan.', 35000.00, 20, 15, 142, '/assets/menu-ayam.png', 'active'),
(2, 2, 'Mie Ayam Jamur Bakso', 'mie-ayam-jamur-bakso', 'Mie kenyal dengan topping ayam tumis jamur gurih ditambah bakso sapi asli.', 21000.00, 0, 8, 210, '/assets/menu-bakso.png', 'active'),
(3, 4, 'Es Kopi Susu Aren 500ml', 'es-kopi-susu-aren', 'Kopi espresso pilihan dipadu susu creamy dan manis lembut gula aren murni.', 18000.00, 0, 40, 315, '/assets/menu-kopi.png', 'active'),
(4, 2, 'Bakso Urat Jumbo Kuah Kaldu', 'bakso-urat-jumbo', 'Bakso urat sapi super kenyal disajikan dengan kuah kaldu sapi asli.', 25000.00, 0, 0, 98, '/assets/menu-bakso.png', 'active'),
(5, 5, 'Dimsum Mentai Panggang (4 pcs)', 'dimsum-mentai', 'Dimsum ayam udang lembut dibalut saus mentai gurih lalu di-torch sampai wangi.', 26000.00, 0, 3, 185, '/assets/menu-ayam.png', 'active'),
(6, 1, 'Beef Rice Bowl Teriyaki Spesial', 'beef-rice-bowl-teriyaki-spesial', 'Irisan daging sapi panggang saus teriyaki manis gurih disajikan di atas nasi hangat.', 33500.00, 0, 12, 64, '/assets/cat-nasi.jpg', 'active'),
(7, 1, 'Nasi Goreng Spesial + Sate', 'nasi-goreng-spesial-sate', 'Nasi goreng bumbu rempah spesial lengkap dengan tusukan sate ayam dan acar segar.', 24000.00, 0, 18, 92, '/assets/cat-nasi.jpg', 'active');

-- Coupons
INSERT INTO `coupons` (`id`, `code`, `min_purchase`, `discount_amount`, `free_shipping`, `is_active`) VALUES
(1, 'MAKANPUAS', 50000.00, 15000.00, TRUE, TRUE);

-- Orders
INSERT INTO `orders` (`id`, `order_number`, `user_id`, `address_id`, `coupon_id`, `subtotal`, `discount_amount`, `shipping_fee`, `service_fee`, `total_amount`, `payment_method`, `payment_status`, `shipping_status`, `kitchen_status`, `notes`) VALUES
(101, 'TKF-89215', 3, 2, NULL, 64000.00, 0.00, 0.00, 0.00, 64000.00, 'GoPay / Midtrans', 'paid', 'pending', 'Baru', 'Sambal dipisah ya. Kopi less sugar, normal ice.');

-- Order Items
INSERT INTO `order_items` (`id`, `order_id`, `product_id`, `product_name`, `price`, `qty`, `subtotal`, `notes`) VALUES
(1, 101, 1, 'Ayam Bakar Madu Komplit', 28000.00, 1, 28000.00, 'Sambal dipisah'),
(2, 101, 3, 'Es Kopi Susu Aren 500ml', 18000.00, 2, 36000.00, 'Less sugar, normal ice');
