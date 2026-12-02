-- ============================================================
-- SMART CART - Sample Dummy Data
-- Run after schema.sql
-- Default password for all seeded users is: Password@123
-- (bcrypt hash below corresponds to that plaintext)
-- ============================================================

USE smart_cart;

INSERT INTO users (name, email, password, phone, address, role) VALUES
('Admin User', 'admin@smartcart.com', '$2b$10$CwTycUXWue0Thq9StjUM0uJ8NqF7cj4b8lRw1Z2Zq8GzKZzI9W3Oi', '9999999999', 'Head Office, Pune', 'admin'),
('Vishal Jadhav', 'vishal@example.com', '$2b$10$CwTycUXWue0Thq9StjUM0uJ8NqF7cj4b8lRw1Z2Zq8GzKZzI9W3Oi', '9876543210', 'Pune, Maharashtra', 'customer'),
('Asha Patil', 'asha@example.com', '$2b$10$CwTycUXWue0Thq9StjUM0uJ8NqF7cj4b8lRw1Z2Zq8GzKZzI9W3Oi', '9876500000', 'Mumbai, Maharashtra', 'customer');

INSERT INTO categories (name, description) VALUES
('Groceries', 'Daily essential grocery items'),
('Beverages', 'Soft drinks, juices and water'),
('Snacks', 'Packaged snacks and namkeen'),
('Dairy', 'Milk, cheese and dairy products'),
('Personal Care', 'Soaps, shampoos and hygiene products');

INSERT INTO products (name, description, price, gst_percent, stock, category_id, image, sku) VALUES
('Basmati Rice 5kg', 'Premium long grain basmati rice', 450.00, 5, 100, 1, '/uploads/products/placeholder.png', 'SKU-GRO-001'),
('Wheat Flour 5kg', 'Chakki fresh atta', 220.00, 5, 150, 1, '/uploads/products/placeholder.png', 'SKU-GRO-002'),
('Sunflower Oil 1L', 'Refined sunflower cooking oil', 150.00, 5, 200, 1, '/uploads/products/placeholder.png', 'SKU-GRO-003'),
('Coca Cola 750ml', 'Chilled soft drink bottle', 45.00, 12, 300, 2, '/uploads/products/placeholder.png', 'SKU-BEV-001'),
('Orange Juice 1L', 'Packaged fresh orange juice', 110.00, 12, 120, 2, '/uploads/products/placeholder.png', 'SKU-BEV-002'),
('Mineral Water 1L', 'Packaged drinking water', 20.00, 12, 500, 2, '/uploads/products/placeholder.png', 'SKU-BEV-003'),
('Potato Chips 100g', 'Crunchy salted potato chips', 35.00, 18, 250, 3, '/uploads/products/placeholder.png', 'SKU-SNK-001'),
('Namkeen Mix 200g', 'Spicy mixed namkeen', 60.00, 18, 180, 3, '/uploads/products/placeholder.png', 'SKU-SNK-002'),
('Toned Milk 1L', 'Fresh toned milk pouch', 55.00, 5, 300, 4, '/uploads/products/placeholder.png', 'SKU-DRY-001'),
('Processed Cheese 200g', 'Cheese slices pack', 130.00, 12, 90, 4, '/uploads/products/placeholder.png', 'SKU-DRY-002'),
('Herbal Soap 100g', 'Natural herbal bathing soap', 40.00, 18, 220, 5, '/uploads/products/placeholder.png', 'SKU-PC-001'),
('Shampoo 200ml', 'Anti-dandruff shampoo bottle', 180.00, 18, 140, 5, '/uploads/products/placeholder.png', 'SKU-PC-002');

-- Sample recommendations: suggest other products from same category
INSERT INTO product_recommendations (product_id, recommended_product_id, score) VALUES
(1, 2, 8.5), (1, 3, 7.2),
(4, 5, 9.0), (4, 6, 6.8),
(7, 8, 7.5),
(9, 10, 8.0),
(11, 12, 7.8);
