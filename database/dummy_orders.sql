-- Dummy orders for Test User and Swati More. Run once, after schema.sql and seed.sql:
--   mysql -u root smart_cart < database/dummy_orders.sql
-- Users and products are looked up by email / SKU, so ids don't need to match the JSON stores.

INSERT INTO users (name, email, password, phone, address, role)
SELECT 'Test User', 'testuser@example.com', '$2b$10$na0gDYjVWIbUpW24Ajby7OjmNeWyVHxhkatN7KqqiX.KjDJh8KJ0G', NULL, NULL, 'customer'
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'testuser@example.com');

INSERT INTO users (name, email, password, phone, address, role)
SELECT 'Swati More', 'swati@example.com', '$2b$10$QIkEl40pgl33u5T1dvwxQ.Pbnt4wTjA46l.aJ.Up.5qBABiPPDMDm', NULL, 'Vadodara, Gujarat, India', 'customer'
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'swati@example.com');

-- Products referenced below that may be missing from seed.sql
INSERT INTO products (name, description, price, gst_percent, stock, sku)
SELECT 'Herbal Soap 100g', 'Natural herbal bathing soap', 40.00, 18, 220, 'SKU-PC-001'
WHERE NOT EXISTS (SELECT 1 FROM products WHERE sku = 'SKU-PC-001');

-- ---------- Test User: order 1 (completed, UPI) ----------
INSERT INTO orders (order_number, user_id, total_amount, gst_amount, grand_total, status, created_at)
VALUES ('ORD-DUMMY-1001', (SELECT id FROM users WHERE email = 'testuser@example.com'), 915.00, 45.75, 960.75, 'completed', NOW() - INTERVAL 5 DAY);
SET @oid = LAST_INSERT_ID();
INSERT INTO order_details (order_id, product_id, product_name, quantity, price, subtotal)
SELECT @oid, id, name, 1, price, price * 1 FROM products WHERE sku = 'SKU-GRO-001'
UNION ALL SELECT @oid, id, name, 2, price, price * 2 FROM products WHERE sku = 'SKU-GRO-003'
UNION ALL SELECT @oid, id, name, 3, price, price * 3 FROM products WHERE sku = 'SKU-DRY-001';
INSERT INTO payments (order_id, payment_method, payment_status, transaction_id, amount, created_at)
VALUES (@oid, 'upi', 'success', 'TXN-DUMMY-1001', 960.75, NOW() - INTERVAL 5 DAY);

-- ---------- Test User: order 2 (shipped, card) ----------
INSERT INTO orders (order_number, user_id, total_amount, gst_amount, grand_total, status, created_at)
VALUES ('ORD-DUMMY-1002', (SELECT id FROM users WHERE email = 'testuser@example.com'), 260.00, 46.80, 306.80, 'shipped', NOW() - INTERVAL 3 DAY);
SET @oid = LAST_INSERT_ID();
INSERT INTO order_details (order_id, product_id, product_name, quantity, price, subtotal)
SELECT @oid, id, name, 2, price, price * 2 FROM products WHERE sku = 'SKU-PC-001'
UNION ALL SELECT @oid, id, name, 1, price, price * 1 FROM products WHERE sku = 'SKU-PC-002';
INSERT INTO payments (order_id, payment_method, payment_status, transaction_id, amount, created_at)
VALUES (@oid, 'card', 'success', 'TXN-DUMMY-1002', 306.80, NOW() - INTERVAL 3 DAY);

-- ---------- Test User: order 3 (pending, cash) ----------
INSERT INTO orders (order_number, user_id, total_amount, gst_amount, grand_total, status, created_at)
VALUES ('ORD-DUMMY-1003', (SELECT id FROM users WHERE email = 'testuser@example.com'), 250.00, 34.20, 284.20, 'pending', NOW() - INTERVAL 1 DAY);
SET @oid = LAST_INSERT_ID();
INSERT INTO order_details (order_id, product_id, product_name, quantity, price, subtotal)
SELECT @oid, id, name, 4, price, price * 4 FROM products WHERE sku = 'SKU-BEV-001'
UNION ALL SELECT @oid, id, name, 2, price, price * 2 FROM products WHERE sku = 'SKU-SNK-001';
INSERT INTO payments (order_id, payment_method, payment_status, transaction_id, amount, created_at)
VALUES (@oid, 'cash', 'pending', NULL, 284.20, NOW() - INTERVAL 1 DAY);

-- ---------- Swati More: order 1 (completed, wallet) ----------
INSERT INTO orders (order_number, user_id, total_amount, gst_amount, grand_total, status, created_at)
VALUES ('ORD-DUMMY-2001', (SELECT id FROM users WHERE email = 'swati@example.com'), 680.00, 50.80, 730.80, 'completed', NOW() - INTERVAL 7 DAY);
SET @oid = LAST_INSERT_ID();
INSERT INTO order_details (order_id, product_id, product_name, quantity, price, subtotal)
SELECT @oid, id, name, 2, price, price * 2 FROM products WHERE sku = 'SKU-GRO-002'
UNION ALL SELECT @oid, id, name, 1, price, price * 1 FROM products WHERE sku = 'SKU-DRY-002'
UNION ALL SELECT @oid, id, name, 1, price, price * 1 FROM products WHERE sku = 'SKU-BEV-002';
INSERT INTO payments (order_id, payment_method, payment_status, transaction_id, amount, created_at)
VALUES (@oid, 'wallet', 'success', 'TXN-DUMMY-2001', 730.80, NOW() - INTERVAL 7 DAY);

-- ---------- Swati More: order 2 (paid, UPI) ----------
INSERT INTO orders (order_number, user_id, total_amount, gst_amount, grand_total, status, created_at)
VALUES ('ORD-DUMMY-2002', (SELECT id FROM users WHERE email = 'swati@example.com'), 300.00, 46.80, 346.80, 'paid', NOW() - INTERVAL 2 DAY);
SET @oid = LAST_INSERT_ID();
INSERT INTO order_details (order_id, product_id, product_name, quantity, price, subtotal)
SELECT @oid, id, name, 3, price, price * 3 FROM products WHERE sku = 'SKU-SNK-002'
UNION ALL SELECT @oid, id, name, 6, price, price * 6 FROM products WHERE sku = 'SKU-BEV-003';
INSERT INTO payments (order_id, payment_method, payment_status, transaction_id, amount, created_at)
VALUES (@oid, 'upi', 'success', 'TXN-DUMMY-2002', 346.80, NOW() - INTERVAL 2 DAY);
