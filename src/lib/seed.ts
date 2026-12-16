import db, { initDb } from './db';

export function seedZohoData() {
  initDb();

  const outletCount = db.prepare('SELECT COUNT(*) as count FROM outlets').get() as { count: number };
  if (outletCount.count === 0) {
    // 1. Outlets
    const insertOutlet = db.prepare(`
      INSERT INTO outlets (name, code, type, address, phone, gstin)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    const outlet1 = insertOutlet.run('Electronics Showroom', 'ZOHO-ELEC-01', 'electronics', 'Shop 42, Digital Boulevard, Bangalore', '+91 80 4123 4567', '29AAACZ1122D1Z0');
    const outlet2 = insertOutlet.run('Building Materials Mart', 'ZOHO-BLD-02', 'building_materials', 'Yard 12, Industrial Outer Ring Road, Bangalore', '+91 80 4987 6543', '29AAACZ1122D1Z0');
    const outlet3 = insertOutlet.run('Electrical Spares & Cables', 'ZOHO-ELC-03', 'electrical_spares', 'No 8, Electrical Market Cross, Bangalore', '+91 80 4555 7890', '29AAACZ1122D1Z0');

    // 2. Registers
    const insertReg = db.prepare(`
      INSERT INTO registers (outlet_id, name, current_cashier, opening_cash, status)
      VALUES (?, ?, ?, ?, 'OPEN')
    `);
    insertReg.run(outlet1.lastInsertRowid, 'Counter 1 (Main POS)', 'Kavitha R (Store Cashier)', 2000.0);
    insertReg.run(outlet1.lastInsertRowid, 'Mobile Register 1 (Floor Handheld)', 'Anand S (Sales Exec)', 500.0);
    insertReg.run(outlet2.lastInsertRowid, 'Counter 1 (Weighing & Yard POS)', 'Ramesh K (Yard Cashier)', 5000.0);
    insertReg.run(outlet3.lastInsertRowid, 'Counter 1 (Quick Billing POS)', 'Suresh M (Cashier)', 1500.0);

    // 3. Customers
    const insertCustomer = db.prepare(`
      INSERT INTO customers (outlet_id, name, phone, email, gstin, outstanding_receivables, credit_limit, loyalty_points)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertCustomer.run(outlet1.lastInsertRowid, 'Priya Sunder', '+91 98450 12345', 'priya.sunder@gmail.com', '', 0.0, 50000, 420);
    insertCustomer.run(outlet1.lastInsertRowid, 'Karthik Electronics Hub', '+91 99001 22334', 'karthik.hub@gmail.com', '29AAACK1122E1Z8', 18500.0, 150000, 910);
    insertCustomer.run(outlet2.lastInsertRowid, 'Sri Lakshmi Construction Works', '+91 98800 76543', 'slc.projects@rediffmail.com', '29AABCS9876Q1Z2', 45000.0, 300000, 1850);
    insertCustomer.run(outlet3.lastInsertRowid, 'Praveen Electrical Contractors', '+91 97410 44556', 'praveen.spares@yahoo.com', '29AAACP5544E1ZM', 6800.0, 100000, 310);

    // 4. Items (With real Zoho inventory attributes)
    const insertItem = db.prepare(`
      INSERT INTO items (outlet_id, category_name, name, sku, barcode, hsn_or_sac, tax_preference, gst_rate, cost_price, selling_price, stock_on_hand, unit, reorder_point, track_serial, condition)
      VALUES (?, ?, ?, ?, ?, ?, 'TAXABLE', ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    // Electronics (with IMEI / Serial tracking enabled)
    insertItem.run(outlet1.lastInsertRowid, 'Smartphones', 'Apple iPhone 15 Pro (128GB, Natural Titanium)', 'IPH-15P-128', '89012399001', '8517', 18.0, 98000, 124900, 6, 'pcs', 2, 1, 'new');
    insertItem.run(outlet1.lastInsertRowid, 'Televisions', 'LG 55" OLED 4K Cinema Screen Smart TV', 'LG-OLED-55', '89012399002', '8528', 18.0, 61000, 78990, 8, 'pcs', 3, 1, 'new');
    insertItem.run(outlet1.lastInsertRowid, 'Appliances', 'Voltas 1.5 Ton 3-Star Split Inverter Air Conditioner', 'VOL-AC-15T', '89012399003', '8415', 28.0, 26000, 36490, 12, 'pcs', 4, 1, 'new');
    insertItem.run(outlet1.lastInsertRowid, 'Audio', 'Sony WH-1000XM5 Wireless Noise-Cancelling Headphones', 'SNY-WH-XM5', '89012399004', '8518', 18.0, 21000, 29990, 3, 'pcs', 5, 1, 'refurbished');

    // Building Materials (with fractional units: bags, sq.ft, meters)
    insertItem.run(outlet2.lastInsertRowid, 'Cement', 'Birla A1 Premium Portland Pozzolana Cement (50kg)', 'BLD-BIR-50K', '89012399101', '2523', 28.0, 310, 385, 340, 'pcs', 50, 0, 'new');
    insertItem.run(outlet2.lastInsertRowid, 'Tiles', 'Somany Premium Italian Marble-Finish Floor Tiles (2x2)', 'BLD-SOM-600', '89012399102', '6907', 18.0, 42, 62, 1800, 'sq.ft', 300, 0, 'new');
    insertItem.run(outlet2.lastInsertRowid, 'Plumbing', 'Finolex Schedule 40 Heavy UPVC Plumbing Pipe 1.25" (10ft)', 'BLD-FIN-125', '89012399103', '3917', 18.0, 210, 295, 22, 'm', 30, 0, 'new');
    insertItem.run(outlet2.lastInsertRowid, 'Plywood', 'Greenply 710 Marine Boiling Waterproof Plywood 16mm (8x4)', 'BLD-GRN-16M', '89012399104', '4412', 18.0, 2800, 3750, 45, 'pcs', 10, 0, 'new');

    // Electrical Spares & Components
    insertItem.run(outlet3.lastInsertRowid, 'Switchgear', 'Legrand 25A Double Pole Miniature Circuit Breaker (MCB)', 'ELC-LEG-25A', '89012399201', '8536', 18.0, 210, 310, 95, 'pcs', 20, 0, 'new');
    insertItem.run(outlet3.lastInsertRowid, 'Cables', 'Polycab 4.0 sq.mm Flame Retardant Lead-Free Cable (90m)', 'ELC-POL-4MM', '89012399202', '8544', 18.0, 2650, 3450, 4, 'box', 6, 0, 'new');
    insertItem.run(outlet3.lastInsertRowid, 'Sockets', 'Havells Fabio 16A 3-Pin Shuttered Socket Module', 'ELC-HAV-16S', '89012399203', '8536', 18.0, 95, 155, 150, 'pcs', 30, 0, 'new');
    insertItem.run(outlet3.lastInsertRowid, 'Lighting', 'Wipro 15W Slim LED Surface Panel Downlight (Warm White)', 'ELC-WIP-15W', '89012399204', '9405', 18.0, 160, 260, 80, 'pcs', 15, 0, 'new');

    // 5. Initial Sample Invoices
    const insertInvoice = db.prepare(`
      INSERT INTO invoices (invoice_number, outlet_id, register_id, customer_id, sales_channel, order_status, subtotal, cgst, sgst, igst, discount_amount, total_amount, payment_mode)
      VALUES (?, ?, 1, 1, 'Point of Sale', 'CLOSED', ?, ?, ?, 0.0, 0.0, ?, ?)
    `);

    const inv1 = insertInvoice.run('INV-00001', outlet1.lastInsertRowid, 124900.0, 11241.0, 11241.0, 147382.0, 'UPI');

    const insertInvItem = db.prepare(`
      INSERT INTO invoice_items (invoice_id, item_id, item_name, quantity, rate, gst_rate, tax_amount, total, serial_number)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertInvItem.run(inv1.lastInsertRowid, 1, 'Apple iPhone 15 Pro (128GB, Natural Titanium)', 1, 124900.0, 18.0, 22482.0, 147382.0, 'IMEI-358921104829102');
  }

  // Seed vendors if empty (supports upgrading existing DB)
  const vendorCount = db.prepare('SELECT COUNT(*) as count FROM vendors').get() as { count: number };
  if (vendorCount.count === 0) {
    const insertVendor = db.prepare(`
      INSERT INTO vendors (outlet_id, name, contact_person, phone, email, gstin, payables_balance)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    insertVendor.run(1, 'Ingram Micro India Pvt Ltd', 'Vikram Rao', '+91 80 6611 2200', 'orders@ingrammicro.in', '29AAACI1234M1Z1', 120000.0);
    insertVendor.run(2, 'UltraTech & Somany Distributors', 'Mahesh Gupta', '+91 98451 55443', 'dispatch@blddist.in', '29AAACU4321K1Z9', 48500.0);
    insertVendor.run(3, 'Polycab & Legrand Wholesale', 'Sanjay Nair', '+91 98802 99881', 'sales@elcwholesale.in', '29AAACP7788P1Z4', 18000.0);
  }

  // Seed warranties if empty
  const warrantyCount = db.prepare('SELECT COUNT(*) as count FROM warranties').get() as { count: number };
  if (warrantyCount.count === 0) {
    db.prepare(`
      INSERT INTO warranties (outlet_id, invoice_number, item_id, item_name, customer_name, serial_number, duration_months, expiry_date, status)
      VALUES (1, 'INV-00001', 1, 'Apple iPhone 15 Pro (128GB, Natural Titanium)', 'Priya Sunder', 'IMEI-358921104829102', 12, datetime('now', '+1 year'), 'ACTIVE')
    `).run();
  }

  // Seed sample Purchase Order if empty
  const poCount = db.prepare('SELECT COUNT(*) as count FROM purchase_orders').get() as { count: number };
  if (poCount.count === 0) {
    const poRes = db.prepare(`
      INSERT INTO purchase_orders (po_number, outlet_id, vendor_id, status, total_amount, notes)
      VALUES ('PO-00001', 1, 1, 'ISSUED', 105000.0, 'Restock Sony headphones')
    `).run();
    db.prepare(`
      INSERT INTO purchase_order_items (po_id, item_id, item_name, quantity, cost_rate, total)
      VALUES (?, 4, 'Sony WH-1000XM5 Wireless Noise-Cancelling Headphones', 5, 21000.0, 105000.0)
    `).run(poRes.lastInsertRowid);
  }
}
