require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { initSchema } = require('./database/db');

const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const salesRoutes = require('./routes/sales');
const inventoryRoutes = require('./routes/inventory');
const analyticsRoutes = require('./routes/analytics');
const settingsRoutes = require('./routes/settings');
const syncRoutes = require('./routes/sync');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files
app.use('/receipts', express.static(path.join(__dirname, 'receipts')));
app.use('/exports', express.static(path.join(__dirname, 'exports')));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/sales', salesRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/sync', syncRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    error: 'Something went wrong!', 
    message: process.env.NODE_ENV === 'development' ? err.message : undefined 
  });
});

// Initialize database and start server
(async () => {
  try {
    const db = await initSchema();
    
    // Check if database has data, if not, initialize with sample data
    const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get();
    
    if (userCount.count === 0) {
      console.log('Database empty, initializing with sample data...');
      const bcrypt = require('bcryptjs');
      
      // Create users
      const hashedPassword = await bcrypt.hash('admin123', 10);
      db.prepare('INSERT INTO users (username, password, role, full_name, email) VALUES (?, ?, ?, ?, ?)').run('admin', hashedPassword, 'admin', 'System Administrator', 'admin@retailstore.com');
      db.prepare('INSERT INTO users (username, password, role, full_name, email) VALUES (?, ?, ?, ?, ?)').run('cashier1', await bcrypt.hash('cashier123', 10), 'cashier', 'John Doe', 'john@retailstore.com');
      db.prepare('INSERT INTO users (username, password, role, full_name, email) VALUES (?, ?, ?, ?, ?)').run('manager1', await bcrypt.hash('manager123', 10), 'manager', 'Jane Smith', 'jane@retailstore.com');
      
      // Create sample products - Mobile Phones & Accessories
      const sampleProducts = [
        ['1234567890001', 'iPhone 15 Pro Max 256GB', 'Latest Apple flagship phone', 1199.99, 950.00, 'Smartphones', 15, 5],
        ['1234567890002', 'Samsung Galaxy S24 Ultra', 'Premium Android flagship', 1099.99, 880.00, 'Smartphones', 20, 5],
        ['1234567890003', 'iPhone 14 128GB', 'Previous gen iPhone', 799.99, 650.00, 'Smartphones', 25, 8],
        ['1234567890004', 'Samsung Galaxy A54', 'Mid-range Android phone', 449.99, 350.00, 'Smartphones', 30, 10],
        ['1234567890005', 'Google Pixel 8 Pro', 'Google flagship phone', 999.99, 800.00, 'Smartphones', 12, 5],
        ['1234567890006', 'Phone Case - Clear', 'Universal clear phone case', 19.99, 8.00, 'Accessories', 100, 20],
        ['1234567890007', 'USB-C Fast Charger 25W', 'Fast charging adapter', 29.99, 12.00, 'Accessories', 80, 15],
        ['1234567890008', 'Wireless Earbuds', 'Bluetooth 5.0 earbuds', 79.99, 35.00, 'Accessories', 50, 10],
        ['1234567890009', 'Screen Protector - Tempered Glass', 'Premium screen protection', 14.99, 5.00, 'Accessories', 150, 30],
        ['1234567890010', 'Power Bank 20000mAh', 'Fast charging power bank', 49.99, 25.00, 'Accessories', 40, 10],
        ['1234567890011', 'Phone Holder - Car Mount', 'Magnetic car phone holder', 24.99, 10.00, 'Accessories', 60, 15],
        ['1234567890012', 'Lightning Cable 2m', 'Apple certified cable', 19.99, 8.00, 'Accessories', 90, 20],
        ['1234567890013', 'Samsung Galaxy Tab S9', 'Android tablet', 649.99, 520.00, 'Tablets', 10, 3],
        ['1234567890014', 'iPad Air 64GB', 'Apple tablet', 599.99, 480.00, 'Tablets', 12, 3],
        ['1234567890015', 'Apple Watch Series 9', 'Latest Apple smartwatch', 399.99, 320.00, 'Smartwatches', 18, 5],
      ];
      
      const productStmt = db.prepare('INSERT INTO products (barcode, name, description, price, cost, category, stock_quantity, min_stock_level) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
      sampleProducts.forEach(product => productStmt.run(...product));
      
      console.log('✓ Sample data initialized');
    }
    
    app.listen(PORT, () => {
      console.log(`POS Server running on port ${PORT}`);
      console.log(`Environment: ${process.env.NODE_ENV}`);
    });
  } catch (error) {
    console.error('Failed to initialize database:', error);
    process.exit(1);
  }
})();
