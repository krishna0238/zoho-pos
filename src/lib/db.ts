import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.join(process.cwd(), 'zoho_pos.db');
const db = new Database(dbPath);
db.pragma('journal_mode = WAL');

function ensureColumn(table: string, column: string, definition: string) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  if (!cols.some((c) => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

export function initDb() {
  db.exec(`
    -- Organizations & Stores (Outlets)
    CREATE TABLE IF NOT EXISTS outlets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      code TEXT NOT NULL,
      type TEXT NOT NULL, -- 'electronics', 'building_materials', 'electrical_spares', 'retail'
      address TEXT,
      phone TEXT,
      gstin TEXT,
      currency TEXT DEFAULT 'INR (₹)',
      receipt_footer TEXT DEFAULT 'Thank you for shopping with us! Goods once sold will be exchanged as per policy.',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Cash Registers & Shift Management
    CREATE TABLE IF NOT EXISTS registers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      outlet_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      current_cashier TEXT DEFAULT 'Admin Cashier',
      opening_cash REAL DEFAULT 1000.0,
      closing_cash REAL DEFAULT 0.0,
      status TEXT DEFAULT 'OPEN', -- 'OPEN', 'CLOSED'
      opened_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      closed_at DATETIME,
      FOREIGN KEY (outlet_id) REFERENCES outlets(id)
    );

    -- Customers (CRM & Khata Credit Ledger)
    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      outlet_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      phone TEXT,
      email TEXT,
      gstin TEXT,
      outstanding_receivables REAL DEFAULT 0.0,
      credit_limit REAL DEFAULT 50000.0,
      loyalty_points INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (outlet_id) REFERENCES outlets(id)
    );

    -- Customer Payments / Khata Collections
    CREATE TABLE IF NOT EXISTS customer_payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      outlet_id INTEGER NOT NULL,
      customer_id INTEGER NOT NULL,
      amount REAL NOT NULL,
      payment_mode TEXT DEFAULT 'CASH',
      reference_note TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (outlet_id) REFERENCES outlets(id),
      FOREIGN KEY (customer_id) REFERENCES customers(id)
    );

    -- Vendors / Suppliers
    CREATE TABLE IF NOT EXISTS vendors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      outlet_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      contact_person TEXT,
      phone TEXT,
      email TEXT,
      gstin TEXT,
      payables_balance REAL DEFAULT 0.0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (outlet_id) REFERENCES outlets(id)
    );

    -- Item Categories
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      outlet_type TEXT NOT NULL
    );

    -- Items Master Catalog (Zoho Inventory sync)
    CREATE TABLE IF NOT EXISTS items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      outlet_id INTEGER NOT NULL,
      category_id INTEGER,
      category_name TEXT DEFAULT 'General',
      name TEXT NOT NULL,
      sku TEXT UNIQUE,
      barcode TEXT,
      hsn_or_sac TEXT,
      tax_preference TEXT DEFAULT 'TAXABLE',
      gst_rate REAL DEFAULT 18.0,
      cost_price REAL NOT NULL,
      selling_price REAL NOT NULL,
      stock_on_hand REAL DEFAULT 0,
      unit TEXT DEFAULT 'pcs', -- 'pcs', 'm', 'sq.ft', 'kg', 'box'
      reorder_point REAL DEFAULT 5,
      track_serial INTEGER DEFAULT 0,
      condition TEXT DEFAULT 'new',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (outlet_id) REFERENCES outlets(id)
    );

    -- Sales Orders & Invoices (Held/Parked and Completed)
    CREATE TABLE IF NOT EXISTS invoices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_number TEXT UNIQUE NOT NULL,
      outlet_id INTEGER NOT NULL,
      register_id INTEGER,
      customer_id INTEGER,
      sales_channel TEXT DEFAULT 'Point of Sale', -- 'Point of Sale', 'Commerce', 'Direct Sales'
      order_status TEXT DEFAULT 'CLOSED', -- 'CLOSED', 'HELD_PARKED', 'VOID'
      subtotal REAL NOT NULL,
      cgst REAL NOT NULL,
      sgst REAL NOT NULL,
      igst REAL DEFAULT 0.0,
      discount_amount REAL DEFAULT 0.0,
      total_amount REAL NOT NULL,
      payment_mode TEXT DEFAULT 'CASH',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (outlet_id) REFERENCES outlets(id),
      FOREIGN KEY (customer_id) REFERENCES customers(id)
    );

    -- Invoice Line Items
    CREATE TABLE IF NOT EXISTS invoice_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_id INTEGER NOT NULL,
      item_id INTEGER NOT NULL,
      item_name TEXT NOT NULL,
      quantity REAL NOT NULL,
      rate REAL NOT NULL,
      gst_rate REAL NOT NULL,
      tax_amount REAL NOT NULL,
      total REAL NOT NULL,
      serial_number TEXT,
      FOREIGN KEY (invoice_id) REFERENCES invoices(id),
      FOREIGN KEY (item_id) REFERENCES items(id)
    );

    -- Credit Notes & Sales Returns
    CREATE TABLE IF NOT EXISTS credit_notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      credit_note_number TEXT UNIQUE NOT NULL,
      outlet_id INTEGER NOT NULL,
      original_invoice_number TEXT NOT NULL,
      customer_id INTEGER,
      return_reason TEXT,
      refund_amount REAL NOT NULL,
      refund_mode TEXT DEFAULT 'STORE_CREDIT',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (outlet_id) REFERENCES outlets(id)
    );

    -- Purchase Orders
    CREATE TABLE IF NOT EXISTS purchase_orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      po_number TEXT UNIQUE NOT NULL,
      outlet_id INTEGER NOT NULL,
      vendor_id INTEGER NOT NULL,
      status TEXT DEFAULT 'ISSUED', -- 'ISSUED', 'RECEIVED', 'CANCELLED'
      total_amount REAL NOT NULL,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      received_at DATETIME,
      FOREIGN KEY (outlet_id) REFERENCES outlets(id),
      FOREIGN KEY (vendor_id) REFERENCES vendors(id)
    );

    CREATE TABLE IF NOT EXISTS purchase_order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      po_id INTEGER NOT NULL,
      item_id INTEGER NOT NULL,
      item_name TEXT NOT NULL,
      quantity REAL NOT NULL,
      cost_rate REAL NOT NULL,
      total REAL NOT NULL,
      FOREIGN KEY (po_id) REFERENCES purchase_orders(id),
      FOREIGN KEY (item_id) REFERENCES items(id)
    );

    -- Warranties / Serial Tracking
    CREATE TABLE IF NOT EXISTS warranties (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      outlet_id INTEGER NOT NULL,
      invoice_number TEXT NOT NULL,
      item_id INTEGER NOT NULL,
      item_name TEXT NOT NULL,
      customer_name TEXT,
      serial_number TEXT NOT NULL,
      duration_months INTEGER DEFAULT 12,
      start_date DATETIME DEFAULT CURRENT_TIMESTAMP,
      expiry_date DATETIME NOT NULL,
      status TEXT DEFAULT 'ACTIVE', -- 'ACTIVE', 'CLAIMED', 'EXPIRED'
      FOREIGN KEY (outlet_id) REFERENCES outlets(id),
      FOREIGN KEY (item_id) REFERENCES items(id)
    );
  `);

  // Safe column upgrades if an older zoho_pos.db already exists
  ensureColumn('outlets', 'receipt_footer', "TEXT DEFAULT 'Thank you for shopping with us!'");
  ensureColumn('items', 'category_name', "TEXT DEFAULT 'General'");
  ensureColumn('items', 'condition', "TEXT DEFAULT 'new'");
  ensureColumn('invoices', 'sales_channel', "TEXT DEFAULT 'Point of Sale'");
}

initDb();
export default db;
