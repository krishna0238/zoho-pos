'use client';

import React, { useState } from 'react';
import {
  Search,
  ArrowLeft,
  Trash2,
  PauseCircle,
  ShoppingCart,
  X,
  Banknote,
  QrCode,
  CreditCard,
  BookOpen,
  Plus,
} from 'lucide-react';
import type { Item, Customer, CartItem, Outlet } from '@/types/pos';

interface PosTerminalViewProps {
  items: Item[];
  customers: Customer[];
  currentOutlet?: Outlet;
  selectedOutlet: number;
  cart: CartItem[];
  setCart: React.Dispatch<React.SetStateAction<CartItem[]>>;
  heldInvoiceId: number | null;
  setHeldInvoiceId: React.Dispatch<React.SetStateAction<number | null>>;
  onBackHome: () => void;
  onRefresh: () => void;
  onInvoiceCompleted: (invoiceData: Record<string, unknown>) => void;
}

export default function PosTerminalView({
  items,
  customers,
  currentOutlet,
  selectedOutlet,
  cart,
  setCart,
  heldInvoiceId,
  setHeldInvoiceId,
  onBackHome,
  onRefresh,
  onInvoiceCompleted,
}: PosTerminalViewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState('ALL');
  const [selectedCustomer, setSelectedCustomer] = useState('');
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [salesChannel, setSalesChannel] = useState<'Point of Sale' | 'Commerce' | 'Direct Sales'>('Point of Sale');
  const [isMobileCartOpen, setIsMobileCartOpen] = useState(false);

  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [splitTenders, setSplitTenders] = useState({
    CASH: 0,
    UPI: 0,
    CARD: 0,
    CUSTOMER_CREDIT: 0,
  });

  const categories = ['ALL', ...Array.from(new Set(items.map((i) => i.category_name || 'General')))];

  const filteredItems = items.filter((it) => {
    const matchesCat = activeCategory === 'ALL' || (it.category_name || 'General') === activeCategory;
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      it.name.toLowerCase().includes(q) ||
      (it.sku && it.sku.toLowerCase().includes(q)) ||
      (it.barcode && it.barcode.toLowerCase().includes(q));
    return matchesCat && matchesSearch;
  });

  const addToCart = (item: Item) => {
    const existing = cart.find((c) => c.item_id === item.id);
    if (existing) {
      setCart(cart.map((c) => (c.item_id === item.id ? { ...c, quantity: c.quantity + 1 } : c)));
    } else {
      setCart([
        ...cart,
        {
          item_id: item.id,
          name: item.name,
          rate: item.selling_price,
          gst_rate: item.gst_rate,
          quantity: 1,
          unit: item.unit,
          track_serial: item.track_serial,
          serial_number: item.track_serial ? `SN-${Math.floor(100000 + Math.random() * 900000)}` : '',
        },
      ]);
    }
  };

  const removeFromCart = (idx: number) => setCart(cart.filter((_, i) => i !== idx));

  const updateQuantity = (idx: number, qty: number) => {
    if (qty <= 0) return;
    setCart(cart.map((c, i) => (i === idx ? { ...c, quantity: qty } : c)));
  };

  const updateSerial = (idx: number, serial: string) => {
    setCart(cart.map((c, i) => (i === idx ? { ...c, serial_number: serial } : c)));
  };

  const rawSubtotal = cart.reduce((acc, it) => acc + it.quantity * it.rate, 0);
  const cartTax = cart.reduce((acc, it) => acc + (it.quantity * it.rate * it.gst_rate) / 100, 0);
  const cartSubtotal = Math.max(0, rawSubtotal - discountAmount);
  const cartGrandTotal = Math.max(0, cartSubtotal + cartTax);

  const openCheckout = () => {
    setSplitTenders({
      CASH: parseFloat(cartGrandTotal.toFixed(2)),
      UPI: 0,
      CARD: 0,
      CUSTOMER_CREDIT: 0,
    });
    setIsPaymentModalOpen(true);
  };

  const totalTendered = Object.values(splitTenders).reduce((a, b) => Number(a) + Number(b), 0);
  const tenderDiff = parseFloat((cartGrandTotal - totalTendered).toFixed(2));

  const submitOrder = async (orderStatus: 'CLOSED' | 'HELD_PARKED') => {
    if (cart.length === 0) return;
    const customerObj = customers.find((c) => String(c.id) === selectedCustomer);
    const res = await fetch('/api', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'checkout_sale',
        outlet_id: selectedOutlet,
        customer_id: selectedCustomer ? Number(selectedCustomer) : null,
        customer_name: customerObj?.name || 'Walk-in Retail Customer',
        sales_channel: salesChannel,
        split_tenders: orderStatus === 'CLOSED' ? splitTenders : undefined,
        line_items: cart,
        discount_amount: discountAmount,
        order_status: orderStatus,
        held_invoice_id: heldInvoiceId,
      }),
    });

    if (res.ok) {
      const result = await res.json();
      const snapshotItems = [...cart];
      setCart([]);
      setDiscountAmount(0);
      setHeldInvoiceId(null);
      setIsPaymentModalOpen(false);
      setIsMobileCartOpen(false);
      onRefresh();

      if (orderStatus === 'CLOSED') {
        onInvoiceCompleted({
          ...result,
          outlet_name: currentOutlet?.name,
          outlet_address: currentOutlet?.address,
          outlet_phone: currentOutlet?.phone,
          outlet_gstin: currentOutlet?.gstin,
          receipt_footer: currentOutlet?.receipt_footer,
          customer_name: customerObj ? customerObj.name : 'Walk-in Retail Customer',
          customer_phone: customerObj?.phone || 'N/A',
          customer_gstin: customerObj?.gstin || 'Unregistered',
          items: snapshotItems,
          date: new Date().toLocaleString('en-IN'),
        });
      }
    }
  };

  const renderCartBody = () => (
    <>
      <div>
        <div className="flex items-center justify-between pb-3 border-b border-[#ECECE7]">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-[#111111]">Current Bill</span>
            <span className="text-[11px] bg-[#F7F7F5] border border-[#E6E6E0] text-[#111111] font-mono px-2 py-0.5 rounded-full">
              {cart.length}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {cart.length > 0 && (
              <button
                onClick={() => submitOrder('HELD_PARKED')}
                className="text-[11px] bg-[#FFFBEB] border border-[#FDE68A] text-[#B45309] hover:bg-[#FEF3C7] px-2.5 py-1 rounded-lg font-medium flex items-center gap-1"
              >
                <PauseCircle className="w-3 h-3" /> Hold
              </button>
            )}
            {cart.length > 0 && (
              <button
                onClick={() => {
                  setCart([]);
                  setHeldInvoiceId(null);
                }}
                className="text-[11px] text-[#F95D3E] hover:underline font-medium"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <div>
            <label className="text-[10px] font-medium text-[#6F6F6A] block mb-1">Customer</label>
            <select
              value={selectedCustomer}
              onChange={(e) => setSelectedCustomer(e.target.value)}
              className="w-full bg-[#FAFAF8] border border-[#E2E2DC] rounded-xl px-2.5 py-1.5 text-xs text-[#111111] focus:outline-none"
            >
              <option value="">Walk-in Customer</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} (Bal: ₹{c.outstanding_receivables})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[10px] font-medium text-[#6F6F6A] block mb-1">Channel</label>
            <select
              value={salesChannel}
              onChange={(e) => setSalesChannel(e.target.value as 'Point of Sale' | 'Commerce' | 'Direct Sales')}
              className="w-full bg-[#FAFAF8] border border-[#E2E2DC] rounded-xl px-2.5 py-1.5 text-xs text-[#111111] focus:outline-none"
            >
              <option value="Point of Sale">Point of Sale</option>
              <option value="Commerce">Commerce</option>
              <option value="Direct Sales">Direct Sales</option>
            </select>
          </div>
        </div>

        <div className="overflow-y-auto max-h-[280px] mt-3 flex flex-col gap-2">
          {cart.length === 0 ? (
            <div className="py-12 text-center text-xs text-[#8A8A84]">
              Register ready. Click items or scan a barcode.
            </div>
          ) : (
            cart.map((item, index) => (
              <div key={index} className="border border-[#ECECE7] p-3 rounded-xl flex flex-col gap-1.5 bg-[#FAFAF8]">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-medium text-[#111111]">{item.name}</div>
                    <div className="text-[10px] text-[#6F6F6A] font-mono">
                      ₹{item.rate} × {item.quantity} {item.unit} (+{item.gst_rate}% GST)
                    </div>
                  </div>
                  <button onClick={() => removeFromCart(index)} className="text-[#8A8A84] hover:text-[#F95D3E]">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#EAEAE5]">
                  <input
                    type="number"
                    step="any"
                    min="0.1"
                    value={item.quantity}
                    onChange={(e) => updateQuantity(index, Number(e.target.value))}
                    className="w-14 border border-[#E2E2DC] rounded-lg px-1 py-0.5 text-xs text-center font-mono font-semibold bg-white"
                  />
                  {item.track_serial === 1 && (
                    <input
                      type="text"
                      placeholder="Serial / IMEI"
                      value={item.serial_number}
                      onChange={(e) => updateSerial(index, e.target.value)}
                      className="flex-1 border border-[#E2E2DC] rounded-lg px-2 py-0.5 text-[10px] font-mono bg-white text-[#2F6BFF]"
                    />
                  )}
                  <span className="text-xs font-semibold text-[#111111] font-mono tabular-nums">
                    ₹{(item.quantity * item.rate * (1 + item.gst_rate / 100)).toFixed(2)}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="pt-3 border-t border-[#ECECE7] flex flex-col gap-1.5">
        <div className="flex justify-between text-xs text-[#6F6F6A]">
          <span>Subtotal</span>
          <span className="font-mono tabular-nums">₹{rawSubtotal.toFixed(2)}</span>
        </div>
        <div className="flex justify-between items-center text-xs text-[#6F6F6A]">
          <span>Discount (₹)</span>
          <input
            type="number"
            min="0"
            value={discountAmount}
            onChange={(e) => setDiscountAmount(Math.max(0, Number(e.target.value)))}
            className="w-20 border border-[#E2E2DC] rounded-lg px-2 py-0.5 text-right font-mono text-xs text-[#111111]"
          />
        </div>
        <div className="flex justify-between text-xs text-[#6F6F6A]">
          <span>GST (CGST + SGST)</span>
          <span className="font-mono tabular-nums">₹{cartTax.toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-base font-semibold text-[#111111] pt-2 border-t border-[#ECECE7]">
          <span>Grand Total</span>
          <span className="text-[#111111] font-mono tabular-nums">₹{cartGrandTotal.toFixed(2)}</span>
        </div>
        <button
          onClick={openCheckout}
          disabled={cart.length === 0}
          className={`w-full py-2.5 rounded-xl text-xs font-semibold transition-all mt-1.5 ${
            cart.length > 0
              ? 'bg-[#111111] hover:bg-neutral-800 text-white'
              : 'bg-[#EEEEEA] text-[#9B9B95] cursor-not-allowed'
          }`}
        >
          Proceed to Payment
        </button>
      </div>
    </>
  );

  return (
    <div className="flex-1 flex flex-col lg:flex-row p-4 md:p-6 gap-5 h-full bg-[#F7F7F5] relative">
      {/* Left Catalog */}
      <div className="flex-1 flex flex-col gap-3.5">
        <div className="bg-white p-3 rounded-2xl border border-[#E8E8E3] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-1">
            <Search className="w-4 h-4 text-[#8A8A84] ml-1" />
            <input
              type="text"
              placeholder="Scan barcode, enter SKU, or search catalog..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full text-xs text-[#111111] placeholder-[#9B9B95] focus:outline-none"
            />
          </div>
          <button
            onClick={onBackHome}
            className="text-xs text-[#555550] hover:text-[#111111] flex items-center gap-1 font-medium px-2.5 py-1 rounded-lg bg-[#F7F7F5] border border-[#E6E6E0] shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Exit Register
          </button>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-3.5 py-1 rounded-full text-[11px] font-medium shrink-0 transition-colors ${
                activeCategory === cat
                  ? 'bg-[#111111] text-white'
                  : 'bg-white border border-[#E6E6E0] text-[#555550] hover:border-[#C8C8C2]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 overflow-y-auto max-h-[calc(100vh-200px)] pr-1 pb-20 lg:pb-2">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              onClick={() => item.stock_on_hand > 0 && addToCart(item)}
              className={`bg-white border border-[#E8E8E3] hover:border-[#111111] p-3.5 rounded-2xl flex flex-col justify-between transition-all group ${
                item.stock_on_hand <= 0 ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer active:scale-[0.98]'
              }`}
            >
              <div>
                <div className="flex justify-between items-center text-[10px] text-[#8A8A84] font-mono mb-1.5">
                  <span>{item.sku}</span>
                  <span>{item.gst_rate}% GST</span>
                </div>
                <h4 className="text-xs font-medium text-[#111111] line-clamp-2 leading-snug">{item.name}</h4>
              </div>
              <div className="mt-4 pt-2.5 border-t border-[#F0F0EB] flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold text-[#111111] font-mono tabular-nums">
                    ₹{item.selling_price.toLocaleString('en-IN')}
                    <span className="text-[10px] text-[#8A8A84] font-normal">/{item.unit}</span>
                  </div>
                  <div className="text-[10px] text-[#8A8A84]">
                    {item.stock_on_hand} {item.unit} left
                  </div>
                </div>
                <div className="h-7 w-7 rounded-lg bg-[#F7F7F5] border border-[#E6E6E0] group-hover:bg-[#111111] group-hover:text-white group-hover:border-[#111111] text-[#111111] flex items-center justify-center transition-colors">
                  <Plus className="w-3.5 h-3.5" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Desktop Right Cart */}
      <div className="hidden lg:flex w-96 bg-white border border-[#E8E8E3] rounded-2xl p-5 flex-col justify-between h-[calc(100vh-100px)]">
        {renderCartBody()}
      </div>

      {/* Mobile Floating Cart Pill */}
      <button
        onClick={() => setIsMobileCartOpen(true)}
        className="lg:hidden fixed bottom-5 right-5 z-40 bg-[#111111] text-white px-4 py-3 rounded-full shadow-xl flex items-center gap-2 text-xs font-semibold"
      >
        <ShoppingCart className="w-4 h-4 text-[#F95D3E]" />
        <span>{cart.length} Items • ₹{cartGrandTotal.toFixed(0)}</span>
      </button>

      {isMobileCartOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 flex flex-col justify-end lg:hidden">
          <div className="bg-white rounded-t-3xl p-5 max-h-[85vh] flex flex-col justify-between gap-3 overflow-y-auto">
            <div className="flex justify-end">
              <button onClick={() => setIsMobileCartOpen(false)} className="text-[#8A8A84]">
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderCartBody()}
          </div>
        </div>
      )}

      {/* SPLIT TENDER MODAL */}
      {isPaymentModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl border border-[#E6E6E0]">
            <div className="flex items-center justify-between pb-3 border-b border-[#ECECE7]">
              <h3 className="text-sm font-semibold text-[#111111]">Split Tender Settlement</h3>
              <button onClick={() => setIsPaymentModalOpen(false)} className="text-[#8A8A84] hover:text-[#111111]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 flex flex-col gap-3 text-xs">
              <div className="p-3.5 bg-[#F7F7F5] border border-[#E8E8E3] rounded-xl flex justify-between items-center mb-1">
                <span className="font-medium text-[#555550]">Total Payable</span>
                <span className="text-lg font-semibold font-mono text-[#111111]">₹{cartGrandTotal.toFixed(2)}</span>
              </div>

              <div className="flex items-center justify-between">
                <span className="font-medium text-[#111111] flex items-center gap-2 w-32">
                  <Banknote className="w-4 h-4 text-[#10B981]" /> Cash
                </span>
                <input
                  type="number"
                  step="any"
                  value={splitTenders.CASH}
                  onChange={(e) => setSplitTenders({ ...splitTenders, CASH: Number(e.target.value) })}
                  className="border border-[#E2E2DC] rounded-xl px-3 py-1.5 text-right font-mono font-semibold"
                />
              </div>

              <div className="flex items-center justify-between">
                <span className="font-medium text-[#111111] flex items-center gap-2 w-32">
                  <QrCode className="w-4 h-4 text-[#2F6BFF]" /> UPI / QR
                </span>
                <input
                  type="number"
                  step="any"
                  value={splitTenders.UPI}
                  onChange={(e) => setSplitTenders({ ...splitTenders, UPI: Number(e.target.value) })}
                  className="border border-[#E2E2DC] rounded-xl px-3 py-1.5 text-right font-mono font-semibold"
                />
              </div>

              <div className="flex items-center justify-between">
                <span className="font-medium text-[#111111] flex items-center gap-2 w-32">
                  <CreditCard className="w-4 h-4 text-[#8B5CF6]" /> Card POS
                </span>
                <input
                  type="number"
                  step="any"
                  value={splitTenders.CARD}
                  onChange={(e) => setSplitTenders({ ...splitTenders, CARD: Number(e.target.value) })}
                  className="border border-[#E2E2DC] rounded-xl px-3 py-1.5 text-right font-mono font-semibold"
                />
              </div>

              <div className="flex items-center justify-between">
                <span className="font-medium text-[#111111] flex items-center gap-2 w-32">
                  <BookOpen className="w-4 h-4 text-[#F95D3E]" /> Khata Credit
                </span>
                <input
                  type="number"
                  step="any"
                  value={splitTenders.CUSTOMER_CREDIT}
                  onChange={(e) => setSplitTenders({ ...splitTenders, CUSTOMER_CREDIT: Number(e.target.value) })}
                  className="border border-[#E2E2DC] rounded-xl px-3 py-1.5 text-right font-mono font-semibold"
                />
              </div>

              <div className="mt-2 pt-3 border-t border-[#ECECE7] flex justify-between text-xs font-mono">
                <span className="text-[#6F6F6A]">Allocated</span>
                <span className={tenderDiff === 0 ? 'text-[#059669] font-semibold' : 'text-[#F95D3E] font-semibold'}>
                  ₹{totalTendered.toFixed(2)} {tenderDiff !== 0 && `(Diff: ₹${tenderDiff})`}
                </span>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setIsPaymentModalOpen(false)}
                className="flex-1 py-2.5 text-xs font-medium text-[#555550] border border-[#E2E2DC] rounded-xl"
              >
                Cancel
              </button>
              <button
                onClick={() => submitOrder('CLOSED')}
                disabled={tenderDiff !== 0}
                className={`flex-1 py-2.5 text-xs font-semibold rounded-xl text-white ${
                  tenderDiff === 0 ? 'bg-[#111111] hover:bg-neutral-800' : 'bg-[#D4D4CE] cursor-not-allowed'
                }`}
              >
                Complete Sale
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
