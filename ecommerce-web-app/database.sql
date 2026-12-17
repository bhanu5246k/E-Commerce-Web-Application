CREATE DATABASE IF NOT EXISTS shopnest;
USE shopnest;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('user','admin') NOT NULL DEFAULT 'user',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(180) NOT NULL,
  description TEXT,
  category VARCHAR(100) NOT NULL DEFAULT 'General',
  price DECIMAL(10,2) NOT NULL,
  image_url VARCHAR(600),
  stock INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_products_active (is_active)
);

CREATE TABLE IF NOT EXISTS orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  total_amount DECIMAL(10,2) NOT NULL,
  shipping_address TEXT NOT NULL,
  status ENUM('placed','processing','shipped','delivered','cancelled') NOT NULL DEFAULT 'placed',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  product_id INT NULL,
  product_name VARCHAR(180) NOT NULL,
  unit_price DECIMAL(10,2) NOT NULL,
  quantity INT NOT NULL,
  CONSTRAINT fk_items_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_items_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
);

-- Register your first account through the website, then promote it to admin:
-- UPDATE users SET role='admin' WHERE email='your-email@example.com';

INSERT INTO products (name,description,category,price,image_url,stock) VALUES
('Everyday Backpack','A durable everyday backpack with a clean, minimal design.','Accessories',1499.00,'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800',18),
('Wireless Headphones','Comfortable wireless headphones for work and travel.','Electronics',2499.00,'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800',14),
('Classic Watch','A simple timepiece designed for everyday wear.','Accessories',1899.00,'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800',10),
('Desk Lamp','A warm, focused light for your workspace.','Home',999.00,'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=800',20);
