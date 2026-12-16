import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { seedZohoData } from '@/lib/seed';

seedZohoData();

function getDateFilterSql(timeFilter: string, column = 'created_at') {
  if (timeFilter === 'Today') {
    return `AND date(${column}) = date('now', 'localtime')`;
  }
  if (timeFilter === 'This Quarter') {
    return `AND ${column} >= datetime('now', '-90 days')`;
  }
  // Default: This Month
  return `AND strftime('%Y-%m', ${column}) = strftime('%Y-%m', 'now', 'localtime')`;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const resource = searchParams.get('resource') || 'dashboard';
  const outletId = searchParams.get('outlet_id') || '1';
  const timeFilter = searchParams.get('time_filter') || 'This Month';

  try {
    if (resource === 'dashboard') {
      const outlets = db.prepare('SELECT * FROM outlets').all();
      const currentOutlet = db.prepare('SELECT * FROM outlets WHERE id = ?').get(outletId);
      const registers = db.prepare('SELECT * FROM registers WHERE outlet_id = ?').all(outletId);
      const dateCond = getDateFilterSql(timeFilter, 'created_at');

      const salesMetrics = db.prepare(`
        SELECT 
          COUNT(*) as invoice_count,
          COALESCE(SUM(total_amount), 0) as total_sales,
          COALESCE(SUM(cgst + sgst + igst), 0) as total_tax_collected
        FROM invoices 
        WHERE outlet_id = ? AND order_status = 'CLOSED' ${dateCond}
      `).get(outletId);

      // Channel breakdown for Invoice Summary card
      const channelRows = db.prepare(`
        SELECT 
          COALESCE(sales_channel, 'Point of Sale') as channel,
          COUNT(*) as order_count,
          COALESCE(SUM(total_amount), 0) as total_amount
        FROM invoices
        WHERE outlet_id = ? AND order_status = 'CLOSED' ${dateCond}
        GROUP BY COALESCE(sales_channel, 'Point of Sale')
      `).all(outletId) as Array<{ channel: string; order_count: number; total_amount: number }>;

      const channelBreakdown = {
        'Point of Sale': { orders: 0, amount: 0 },
        'Commerce': { orders: 0, amount: 0 },
        'Direct Sales': { orders: 0, amount: 0 },
      } as Record<string, { orders: number; amount: number }>;

      for (const row of channelRows) {
        if (channelBreakdown[row.channel]) {
          channelBreakdown[row.channel] = { orders: row.order_count, amount: row.total_amount };
        }
      }

      // Daily chart series
      const dailySeries = db.prepare(`
        SELECT 
          strftime('%d %b', created_at) as day_label,
          date(created_at) as day_date,
          COALESCE(SUM(total_amount), 0) as total
        FROM invoices
        WHERE outlet_id = ? AND order_status = 'CLOSED' ${dateCond}
        GROUP BY date(created_at)
        ORDER BY date(created_at) ASC
      `).all(outletId);

      // Outstanding receivables
      const receivables = db.prepare(`
        SELECT 
          COALESCE(SUM(outstanding_receivables), 0) as total_receivables,
          COALESCE(SUM(credit_limit), 0) as total_credit_limit
        FROM customers
        WHERE outlet_id = ?
      `).get(outletId);

      // Top selling items
      const topSellingItems = db.prepare(`
        SELECT 
          ii.item_id,
          ii.item_name,
          SUM(ii.quantity) as total_qty,
          SUM(ii.total) as total_revenue
        FROM invoice_items ii
        JOIN invoices inv ON ii.invoice_id = inv.id
        WHERE inv.outlet_id = ? AND inv.order_status = 'CLOSED' ${getDateFilterSql(timeFilter, 'inv.created_at')}
        GROUP BY ii.item_id, ii.item_name
        ORDER BY total_revenue DESC
        LIMIT 6
      `).all(outletId);

      // Inventory metrics
      const inventoryMetrics = db.prepare(`
        SELECT 
          COUNT(*) as total_skus,
          COALESCE(SUM(stock_on_hand), 0) as total_units,
          COALESCE(SUM(stock_on_hand * selling_price), 0) as inventory_valuation,
          COALESCE(SUM(stock_on_hand * cost_price), 0) as cost_valuation
        FROM items
        WHERE outlet_id = ?
      `).get(outletId);

      const lowStockItems = db.prepare(`
        SELECT * FROM items
        WHERE outlet_id = ? AND stock_on_hand <= reorder_point
        ORDER BY stock_on_hand ASC
      `).all(outletId);

      // Purchase metrics
      const purchaseMetrics = db.prepare(`
        SELECT 
          COUNT(*) as total_pos,
          SUM(CASE WHEN status = 'ISSUED' THEN 1 ELSE 0 END) as pending_pos,
          COALESCE(SUM(total_amount), 0) as total_purchase_value
        FROM purchase_orders
        WHERE outlet_id = ?
      `).get(outletId);

      const vendorPayables = db.prepare(`
        SELECT COALESCE(SUM(payables_balance), 0) as total_payables
        FROM vendors
        WHERE outlet_id = ?
      `).get(outletId);

      return NextResponse.json({
        outlets,
        currentOutlet,
        registers,
        salesMetrics,
        channelBreakdown,
        dailySeries,
        receivables,
        topSellingItems,
        inventoryMetrics,
        lowStockItems,
        purchaseMetrics,
        vendorPayables,
      });
    }

    if (resource === 'items') {
      const items = db.prepare('SELECT * FROM items WHERE outlet_id = ? ORDER BY id DESC').all(outletId);
      return NextResponse.json(items);
    }

    if (resource === 'customers') {
      const customers = db.prepare('SELECT * FROM customers WHERE outlet_id = ? ORDER BY name ASC').all(outletId);
      return NextResponse.json(customers);
    }

    if (resource === 'vendors') {
      const vendors = db.prepare('SELECT * FROM vendors WHERE outlet_id = ? ORDER BY name ASC').all(outletId);
      return NextResponse.json(vendors);
    }

    if (resource === 'invoices') {
      const status = searchParams.get('status');
      let query = `
        SELECT inv.*, c.name as customer_name, c.phone as customer_phone, c.gstin as customer_gstin
        FROM invoices inv
        LEFT JOIN customers c ON inv.customer_id = c.id
        WHERE inv.outlet_id = ?
      `;
      const params: unknown[] = [outletId];
      if (status) {
        query += ' AND inv.order_status = ?';
        params.push(status);
      }
      query += ' ORDER BY inv.id DESC';
      const invoices = db.prepare(query).all(...params) as Array<Record<string, unknown>>;

      const itemsStmt = db.prepare('SELECT * FROM invoice_items WHERE invoice_id = ?');
      const hydrated = invoices.map((inv) => ({
        ...inv,
        items: itemsStmt.all(inv.id),
      }));
      return NextResponse.json(hydrated);
    }

    if (resource === 'credit_notes') {
      const notes = db.prepare(`
        SELECT cn.*, c.name as customer_name
        FROM credit_notes cn
        LEFT JOIN customers c ON cn.customer_id = c.id
        WHERE cn.outlet_id = ?
        ORDER BY cn.id DESC
      `).all(outletId);
      return NextResponse.json(notes);
    }

    if (resource === 'purchase_orders') {
      const pos = db.prepare(`
        SELECT po.*, v.name as vendor_name
        FROM purchase_orders po
        JOIN vendors v ON po.vendor_id = v.id
        WHERE po.outlet_id = ?
        ORDER BY po.id DESC
      `).all(outletId) as Array<Record<string, unknown>>;
      const poItemStmt = db.prepare('SELECT * FROM purchase_order_items WHERE po_id = ?');
      return NextResponse.json(pos.map((p) => ({ ...p, items: poItemStmt.all(p.id) })));
    }

    if (resource === 'registers') {
      const registers = db.prepare('SELECT * FROM registers WHERE outlet_id = ? ORDER BY id ASC').all(outletId) as Array<Record<string, unknown>>;
      const cashSalesStmt = db.prepare(`
        SELECT COALESCE(SUM(total_amount), 0) as cash_total
        FROM invoices
        WHERE outlet_id = ? AND register_id = ? AND order_status = 'CLOSED' AND payment_mode LIKE '%CASH%'
      `);
      return NextResponse.json(
        registers.map((r) => {
          const row = cashSalesStmt.get(outletId, r.id) as { cash_total: number };
          return {
            ...r,
            expected_cash: Number(r.opening_cash || 0) + Number(row?.cash_total || 0),
          };
        })
      );
    }

    if (resource === 'warranties') {
      const warranties = db.prepare('SELECT * FROM warranties WHERE outlet_id = ? ORDER BY id DESC').all(outletId);
      return NextResponse.json(warranties);
    }

    if (resource === 'reports') {
      const taxSummary = db.prepare(`
        SELECT 
          ii.gst_rate,
          SUM(ii.quantity * ii.rate) as taxable_value,
          SUM(ii.tax_amount) as total_tax,
          SUM(ii.total) as gross_total
        FROM invoice_items ii
        JOIN invoices inv ON ii.invoice_id = inv.id
        WHERE inv.outlet_id = ? AND inv.order_status = 'CLOSED'
        GROUP BY ii.gst_rate
        ORDER BY ii.gst_rate ASC
      `).all(outletId);

      const paymentSummary = db.prepare(`
        SELECT 
          payment_mode,
          COUNT(*) as txn_count,
          SUM(total_amount) as total_collected
        FROM invoices
        WHERE outlet_id = ? AND order_status = 'CLOSED'
        GROUP BY payment_mode
      `).all(outletId);

      return NextResponse.json({ taxSummary, paymentSummary });
    }

    return NextResponse.json({ error: 'Unknown resource' }, { status: 400 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unexpected server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { action } = body;

    if (action === 'checkout_sale') {
      const {
        outlet_id,
        register_id = 1,
        customer_id,
        customer_name,
        sales_channel = 'Point of Sale',
        payment_mode = 'CASH',
        split_tenders,
        line_items,
        discount_amount = 0,
        order_status = 'CLOSED',
        held_invoice_id = null,
      } = body;

      if (!line_items || line_items.length === 0) {
        return NextResponse.json({ error: 'Line items cannot be empty' }, { status: 400 });
      }

      let rawSubtotal = 0;
      let totalGst = 0;

      for (const item of line_items) {
        const lineSub = Number(item.quantity) * Number(item.rate);
        const lineTax = (lineSub * Number(item.gst_rate || 0)) / 100;
        rawSubtotal += lineSub;
        totalGst += lineTax;
      }

      const discount = Math.max(0, Number(discount_amount || 0));
      const subtotal = Math.max(0, rawSubtotal - discount);
      const cgst = totalGst / 2;
      const sgst = totalGst / 2;
      const totalAmount = Math.max(0, subtotal + totalGst);

      const checkoutTx = db.transaction(() => {
        // Delete replaced held bill if recalling and completing/re-holding
        if (held_invoice_id) {
          db.prepare('DELETE FROM invoice_items WHERE invoice_id = ?').run(held_invoice_id);
          db.prepare('DELETE FROM invoices WHERE id = ?').run(held_invoice_id);
        }

        const nextSeqRow = db.prepare('SELECT COALESCE(MAX(id), 0) as max_id FROM invoices').get() as { max_id: number };
        const prefix = order_status === 'HELD_PARKED' ? 'HLD' : 'INV';
        const invoiceNumber = `${prefix}-${String(nextSeqRow.max_id + 1).padStart(5, '0')}`;

        let tenderSummary = payment_mode;
        const creditAmount =
          Number(split_tenders?.CUSTOMER_CREDIT || 0) + Number(split_tenders?.CREDIT || 0);

        if (split_tenders) {
          const active = Object.entries(split_tenders)
            .filter(([, val]) => Number(val) > 0)
            .map(([mode, val]) => `${mode === 'CREDIT' ? 'CUSTOMER_CREDIT' : mode}: ₹${val}`);
          if (active.length > 1) tenderSummary = `SPLIT (${active.join(', ')})`;
          else if (active.length === 1) tenderSummary = active[0].split(':')[0];
        }

        const invResult = db.prepare(`
          INSERT INTO invoices (invoice_number, outlet_id, register_id, customer_id, sales_channel, order_status, subtotal, cgst, sgst, igst, discount_amount, total_amount, payment_mode)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0.0, ?, ?, ?)
        `).run(
          invoiceNumber,
          outlet_id,
          register_id,
          customer_id || null,
          sales_channel,
          order_status,
          subtotal,
          cgst,
          sgst,
          discount,
          totalAmount,
          tenderSummary
        );

        const invoiceId = invResult.lastInsertRowid;

        const insertItem = db.prepare(`
          INSERT INTO invoice_items (invoice_id, item_id, item_name, quantity, rate, gst_rate, tax_amount, total, serial_number)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        const updateStock = db.prepare(`
          UPDATE items SET stock_on_hand = MAX(0, stock_on_hand - ?) WHERE id = ?
        `);

        const insertWarranty = db.prepare(`
          INSERT INTO warranties (outlet_id, invoice_number, item_id, item_name, customer_name, serial_number, duration_months, expiry_date, status)
          VALUES (?, ?, ?, ?, ?, ?, 12, datetime('now', '+1 year'), 'ACTIVE')
        `);

        for (const it of line_items) {
          const itemTax = (Number(it.quantity) * Number(it.rate) * Number(it.gst_rate || 0)) / 100;
          const itemTotal = Number(it.quantity) * Number(it.rate) + itemTax;
          insertItem.run(
            invoiceId,
            it.item_id,
            it.name,
            it.quantity,
            it.rate,
            it.gst_rate || 0,
            itemTax,
            itemTotal,
            it.serial_number || null
          );

          if (order_status === 'CLOSED') {
            updateStock.run(it.quantity, it.item_id);
            if (it.serial_number) {
              insertWarranty.run(
                outlet_id,
                invoiceNumber,
                it.item_id,
                it.name,
                customer_name || 'Walk-in Customer',
                it.serial_number
              );
            }
          }
        }

        if (order_status === 'CLOSED' && customer_id) {
          if (creditAmount > 0) {
            db.prepare('UPDATE customers SET outstanding_receivables = outstanding_receivables + ? WHERE id = ?')
              .run(creditAmount, customer_id);
          } else if (tenderSummary === 'CUSTOMER_CREDIT' || tenderSummary === 'CREDIT') {
            db.prepare('UPDATE customers SET outstanding_receivables = outstanding_receivables + ? WHERE id = ?')
              .run(totalAmount, customer_id);
          }

          // Award loyalty points: 1 point per ₹100
          const earnedPoints = Math.floor(totalAmount / 100);
          if (earnedPoints > 0) {
            db.prepare('UPDATE customers SET loyalty_points = loyalty_points + ? WHERE id = ?')
              .run(earnedPoints, customer_id);
          }
        }

        return { invoiceId, invoiceNumber, subtotal, cgst, sgst, discount, totalAmount, tenderSummary };
      });

      const result = checkoutTx();
      return NextResponse.json({ success: true, ...result });
    }

    if (action === 'delete_held_order') {
      const { invoice_id } = body;
      db.transaction(() => {
        db.prepare('DELETE FROM invoice_items WHERE invoice_id = ?').run(invoice_id);
        db.prepare("DELETE FROM invoices WHERE id = ? AND order_status = 'HELD_PARKED'").run(invoice_id);
      })();
      return NextResponse.json({ success: true });
    }

    if (action === 'create_item') {
      const {
        outlet_id,
        category_name = 'General',
        name,
        sku,
        barcode,
        hsn_or_sac,
        gst_rate = 18.0,
        cost_price,
        selling_price,
        stock_on_hand,
        unit = 'pcs',
        reorder_point = 5,
        track_serial = 0,
        condition = 'new',
      } = body;

      const res = db.prepare(`
        INSERT INTO items (outlet_id, category_name, name, sku, barcode, hsn_or_sac, tax_preference, gst_rate, cost_price, selling_price, stock_on_hand, unit, reorder_point, track_serial, condition)
        VALUES (?, ?, ?, ?, ?, ?, 'TAXABLE', ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        outlet_id,
        category_name,
        name,
        sku,
        barcode || '',
        hsn_or_sac || '',
        gst_rate,
        cost_price,
        selling_price,
        stock_on_hand,
        unit,
        reorder_point,
        track_serial ? 1 : 0,
        condition
      );

      return NextResponse.json({ success: true, item_id: res.lastInsertRowid });
    }

    if (action === 'adjust_stock') {
      const { item_id, adjustment_qty } = body;
      db.prepare('UPDATE items SET stock_on_hand = MAX(0, stock_on_hand + ?) WHERE id = ?').run(
        Number(adjustment_qty),
        item_id
      );
      return NextResponse.json({ success: true });
    }

    if (action === 'create_customer') {
      const { outlet_id, name, phone = '', email = '', gstin = '', credit_limit = 50000 } = body;
      const res = db.prepare(`
        INSERT INTO customers (outlet_id, name, phone, email, gstin, outstanding_receivables, credit_limit, loyalty_points)
        VALUES (?, ?, ?, ?, ?, 0.0, ?, 0)
      `).run(outlet_id, name, phone, email, gstin, credit_limit);
      return NextResponse.json({ success: true, customer_id: res.lastInsertRowid });
    }

    if (action === 'collect_customer_payment') {
      const { outlet_id, customer_id, amount, payment_mode = 'CASH', reference_note = '' } = body;
      const amt = Number(amount);
      if (amt <= 0) return NextResponse.json({ error: 'Amount must be greater than zero' }, { status: 400 });

      db.transaction(() => {
        db.prepare(`
          INSERT INTO customer_payments (outlet_id, customer_id, amount, payment_mode, reference_note)
          VALUES (?, ?, ?, ?, ?)
        `).run(outlet_id, customer_id, amt, payment_mode, reference_note);

        db.prepare('UPDATE customers SET outstanding_receivables = MAX(0, outstanding_receivables - ?) WHERE id = ?')
          .run(amt, customer_id);
      })();

      return NextResponse.json({ success: true });
    }

    if (action === 'create_vendor') {
      const { outlet_id, name, contact_person = '', phone = '', email = '', gstin = '' } = body;
      const res = db.prepare(`
        INSERT INTO vendors (outlet_id, name, contact_person, phone, email, gstin, payables_balance)
        VALUES (?, ?, ?, ?, ?, ?, 0.0)
      `).run(outlet_id, name, contact_person, phone, email, gstin);
      return NextResponse.json({ success: true, vendor_id: res.lastInsertRowid });
    }

    if (action === 'create_purchase_order') {
      const { outlet_id, vendor_id, item_id, quantity, cost_rate, notes = '' } = body;
      const item = db.prepare('SELECT name FROM items WHERE id = ?').get(item_id) as { name: string } | undefined;
      if (!item) return NextResponse.json({ error: 'Item not found' }, { status: 404 });

      const qty = Number(quantity);
      const rate = Number(cost_rate);
      const total = qty * rate;

      const poNumber = db.transaction(() => {
        const countRow = db.prepare('SELECT COALESCE(MAX(id), 0) as max_id FROM purchase_orders').get() as { max_id: number };
        const num = `PO-${String(countRow.max_id + 1).padStart(5, '0')}`;

        const poRes = db.prepare(`
          INSERT INTO purchase_orders (po_number, outlet_id, vendor_id, status, total_amount, notes)
          VALUES (?, ?, ?, 'ISSUED', ?, ?)
        `).run(num, outlet_id, vendor_id, total, notes);

        db.prepare(`
          INSERT INTO purchase_order_items (po_id, item_id, item_name, quantity, cost_rate, total)
          VALUES (?, ?, ?, ?, ?, ?)
        `).run(poRes.lastInsertRowid, item_id, item.name, qty, rate, total);

        return num;
      })();

      return NextResponse.json({ success: true, po_number: poNumber });
    }

    if (action === 'receive_purchase_order') {
      const { po_id } = body;
      const po = db.prepare('SELECT * FROM purchase_orders WHERE id = ?').get(po_id) as
        | { id: number; status: string; vendor_id: number; total_amount: number }
        | undefined;
      if (!po) return NextResponse.json({ error: 'PO not found' }, { status: 404 });
      if (po.status === 'RECEIVED') return NextResponse.json({ error: 'PO already received' }, { status: 400 });

      db.transaction(() => {
        const poItems = db.prepare('SELECT * FROM purchase_order_items WHERE po_id = ?').all(po_id) as Array<{
          item_id: number;
          quantity: number;
        }>;
        const incStock = db.prepare('UPDATE items SET stock_on_hand = stock_on_hand + ? WHERE id = ?');
        for (const it of poItems) {
          incStock.run(it.quantity, it.item_id);
        }
        db.prepare("UPDATE purchase_orders SET status = 'RECEIVED', received_at = CURRENT_TIMESTAMP WHERE id = ?").run(po_id);
        db.prepare('UPDATE vendors SET payables_balance = payables_balance + ? WHERE id = ?').run(po.total_amount, po.vendor_id);
      })();

      return NextResponse.json({ success: true });
    }

    if (action === 'issue_credit_note') {
      const {
        outlet_id,
        original_invoice_number,
        customer_id,
        return_reason,
        refund_amount,
        refund_mode = 'STORE_CREDIT',
        restock_item_id = null,
        restock_qty = 0,
      } = body;

      const amt = Number(refund_amount);
      const creditNoteNumber = db.transaction(() => {
        const countRow = db.prepare('SELECT COALESCE(MAX(id), 0) as max_id FROM credit_notes').get() as { max_id: number };
        const num = `CN-${String(countRow.max_id + 1).padStart(5, '0')}`;

        db.prepare(`
          INSERT INTO credit_notes (credit_note_number, outlet_id, original_invoice_number, customer_id, return_reason, refund_amount, refund_mode)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(num, outlet_id, original_invoice_number, customer_id || null, return_reason, amt, refund_mode);

        if (restock_item_id && Number(restock_qty) > 0) {
          db.prepare('UPDATE items SET stock_on_hand = stock_on_hand + ? WHERE id = ?')
            .run(Number(restock_qty), restock_item_id);
        }

        if (refund_mode === 'STORE_CREDIT' && customer_id) {
          db.prepare('UPDATE customers SET outstanding_receivables = MAX(0, outstanding_receivables - ?) WHERE id = ?')
            .run(amt, customer_id);
        }

        return num;
      })();

      return NextResponse.json({ success: true, credit_note_number: creditNoteNumber });
    }

    if (action === 'open_register') {
      const { register_id, cashier_name, opening_cash } = body;
      db.prepare(`
        UPDATE registers 
        SET status = 'OPEN', current_cashier = ?, opening_cash = ?, closing_cash = 0.0, opened_at = CURRENT_TIMESTAMP, closed_at = NULL
        WHERE id = ?
      `).run(cashier_name, Number(opening_cash), register_id);
      return NextResponse.json({ success: true });
    }

    if (action === 'close_register') {
      const { register_id, closing_cash } = body;
      db.prepare(`
        UPDATE registers 
        SET status = 'CLOSED', closing_cash = ?, closed_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(Number(closing_cash), register_id);
      return NextResponse.json({ success: true });
    }

    if (action === 'update_warranty_status') {
      const { warranty_id, status } = body;
      db.prepare('UPDATE warranties SET status = ? WHERE id = ?').run(status, warranty_id);
      return NextResponse.json({ success: true });
    }

    if (action === 'update_outlet_settings') {
      const { outlet_id, name, address, phone, gstin, receipt_footer } = body;
      db.prepare(`
        UPDATE outlets SET name = ?, address = ?, phone = ?, gstin = ?, receipt_footer = ?
        WHERE id = ?
      `).run(name, address, phone, gstin, receipt_footer || '', outlet_id);
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unexpected server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
