export interface Outlet {
  id: number;
  name: string;
  code: string;
  type: string;
  address: string;
  phone: string;
  gstin: string;
  currency: string;
  receipt_footer?: string;
}

export interface Register {
  id: number;
  outlet_id: number;
  name: string;
  current_cashier: string;
  opening_cash: number;
  closing_cash: number;
  expected_cash?: number;
  status: 'OPEN' | 'CLOSED';
  opened_at: string;
  closed_at?: string | null;
}

export interface Customer {
  id: number;
  outlet_id: number;
  name: string;
  phone: string;
  email: string;
  gstin: string;
  outstanding_receivables: number;
  credit_limit: number;
  loyalty_points: number;
}

export interface Vendor {
  id: number;
  outlet_id: number;
  name: string;
  contact_person: string;
  phone: string;
  email: string;
  gstin: string;
  payables_balance: number;
}

export interface Item {
  id: number;
  outlet_id: number;
  category_name: string;
  name: string;
  sku: string;
  barcode: string;
  hsn_or_sac: string;
  tax_preference: string;
  gst_rate: number;
  cost_price: number;
  selling_price: number;
  stock_on_hand: number;
  unit: string;
  reorder_point: number;
  track_serial: number;
  condition?: string;
}

export interface InvoiceItem {
  id?: number;
  item_id: number;
  item_name: string;
  quantity: number;
  rate: number;
  gst_rate: number;
  tax_amount: number;
  total: number;
  serial_number?: string;
  unit?: string;
  track_serial?: number;
}

export interface Invoice {
  id: number;
  invoice_number: string;
  outlet_id: number;
  register_id: number;
  customer_id: number | null;
  customer_name?: string;
  customer_phone?: string;
  customer_gstin?: string;
  sales_channel: 'Point of Sale' | 'Commerce' | 'Direct Sales';
  order_status: 'CLOSED' | 'HELD_PARKED' | 'VOID';
  subtotal: number;
  cgst: number;
  sgst: number;
  igst: number;
  discount_amount: number;
  total_amount: number;
  payment_mode: string;
  created_at: string;
  items?: InvoiceItem[];
}

export interface CreditNote {
  id: number;
  credit_note_number: string;
  outlet_id: number;
  original_invoice_number: string;
  customer_id: number | null;
  customer_name?: string;
  return_reason: string;
  refund_amount: number;
  refund_mode: string;
  created_at: string;
}

export interface PurchaseOrder {
  id: number;
  po_number: string;
  outlet_id: number;
  vendor_id: number;
  vendor_name?: string;
  status: 'ISSUED' | 'RECEIVED' | 'CANCELLED';
  total_amount: number;
  notes?: string;
  created_at: string;
  received_at?: string | null;
  items?: Array<{
    id: number;
    item_id: number;
    item_name: string;
    quantity: number;
    cost_rate: number;
    total: number;
  }>;
}

export interface WarrantyRecord {
  id: number;
  outlet_id: number;
  invoice_number: string;
  item_id: number;
  item_name: string;
  customer_name: string;
  serial_number: string;
  duration_months: number;
  start_date: string;
  expiry_date: string;
  status: 'ACTIVE' | 'CLAIMED' | 'EXPIRED';
}

export interface CartItem {
  item_id: number;
  name: string;
  rate: number;
  gst_rate: number;
  quantity: number;
  unit: string;
  track_serial: number;
  serial_number: string;
}
