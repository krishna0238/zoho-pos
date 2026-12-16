'use client';

import React, { useState } from 'react';
import { FileText, RotateCcw, ShieldCheck, PauseCircle, Printer, Plus, X, PlayCircle, Trash2 } from 'lucide-react';
import type { Invoice, CreditNote, WarrantyRecord, Item, Customer } from '@/types/pos';

interface SalesViewProps {
  invoices: Invoice[];
  creditNotes: CreditNote[];
  warranties: WarrantyRecord[];
  items: Item[];
  customers: Customer[];
  selectedOutlet: number;
  onRefresh: () => void;
  onPrintInvoice: (inv: Invoice) => void;
  onRecallHeldOrder: (inv: Invoice) => void;
}

export default function SalesView({
  invoices,
  creditNotes,
  warranties,
  items,
  customers,
  selectedOutlet,
  onRefresh,
  onPrintInvoice,
  onRecallHeldOrder,
}: SalesViewProps) {
  const [tab, setTab] = useState<'invoices' | 'held' | 'credit_notes' | 'warranties'>('invoices');
  const [isCreditModalOpen, setIsCreditModalOpen] = useState(false);
  const [cnForm, setCnForm] = useState({
    original_invoice_number: '',
    customer_id: '',
    return_reason: 'Customer return / exchange',
    refund_amount: '',
    refund_mode: 'STORE_CREDIT',
    restock_item_id: '',
    restock_qty: '1',
  });

  const closedInvoices = invoices.filter((i) => i.order_status === 'CLOSED');
  const heldInvoices = invoices.filter((i) => i.order_status === 'HELD_PARKED');

  const handleIssueCreditNote = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'issue_credit_note',
        outlet_id: selectedOutlet,
        original_invoice_number: cnForm.original_invoice_number,
        customer_id: cnForm.customer_id ? Number(cnForm.customer_id) : null,
        return_reason: cnForm.return_reason,
        refund_amount: Number(cnForm.refund_amount),
        refund_mode: cnForm.refund_mode,
        restock_item_id: cnForm.restock_item_id ? Number(cnForm.restock_item_id) : null,
        restock_qty: Number(cnForm.restock_qty || 0),
      }),
    });
    if (res.ok) {
      setIsCreditModalOpen(false);
      setCnForm({
        original_invoice_number: '',
        customer_id: '',
        return_reason: 'Customer return / exchange',
        refund_amount: '',
        refund_mode: 'STORE_CREDIT',
        restock_item_id: '',
        restock_qty: '1',
      });
      onRefresh();
    }
  };

  const handleDeleteHeld = async (id: number) => {
    await fetch('/api', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete_held_order', invoice_id: id }),
    });
    onRefresh();
  };

  const handleWarrantyStatus = async (id: number, status: 'ACTIVE' | 'CLAIMED') => {
    await fetch('/api', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'update_warranty_status', warranty_id: id, status }),
    });
    onRefresh();
  };

  return (
    <div className="p-5 md:p-8 max-w-[1440px] w-full mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <span className="text-[11px] font-mono text-[#8A8A84] uppercase tracking-wider">Ledger</span>
          <h2 className="text-2xl font-semibold tracking-tight text-[#111111]">Sales, Returns & Warranties</h2>
        </div>

        <button
          onClick={() => setIsCreditModalOpen(true)}
          className="bg-[#111111] hover:bg-neutral-800 text-white px-4 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" /> Issue Credit Note
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2 mb-5">
        <button
          onClick={() => setTab('invoices')}
          className={`px-3.5 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 ${
            tab === 'invoices' ? 'bg-[#111111] text-white' : 'bg-white border border-[#E6E6E0] text-[#555550]'
          }`}
        >
          <FileText className="w-3.5 h-3.5" /> Invoices ({closedInvoices.length})
        </button>
        <button
          onClick={() => setTab('held')}
          className={`px-3.5 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 ${
            tab === 'held' ? 'bg-[#F95D3E] text-white' : 'bg-white border border-[#E6E6E0] text-[#555550]'
          }`}
        >
          <PauseCircle className="w-3.5 h-3.5" /> Held Orders ({heldInvoices.length})
        </button>
        <button
          onClick={() => setTab('credit_notes')}
          className={`px-3.5 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 ${
            tab === 'credit_notes' ? 'bg-[#111111] text-white' : 'bg-white border border-[#E6E6E0] text-[#555550]'
          }`}
        >
          <RotateCcw className="w-3.5 h-3.5" /> Credit Notes ({creditNotes.length})
        </button>
        <button
          onClick={() => setTab('warranties')}
          className={`px-3.5 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 ${
            tab === 'warranties' ? 'bg-[#111111] text-white' : 'bg-white border border-[#E6E6E0] text-[#555550]'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" /> Serial & Warranties ({warranties.length})
        </button>
      </div>

      {tab === 'invoices' && (
        <div className="bg-white border border-[#E8E8E3] rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAFAF8] text-[#6F6F6A] font-medium uppercase tracking-wider text-[10px] border-b border-[#ECECE7]">
                <tr>
                  <th className="p-4">Invoice #</th>
                  <th className="p-4">Customer</th>
                  <th className="p-4">Channel</th>
                  <th className="p-4">Tender</th>
                  <th className="p-4">Subtotal</th>
                  <th className="p-4">GST</th>
                  <th className="p-4">Total</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F0EB]">
                {closedInvoices.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-10 text-[#8A8A84]">No invoices generated yet.</td>
                  </tr>
                ) : (
                  closedInvoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-[#FAFAF8]">
                      <td className="p-4 font-mono font-semibold text-[#111111]">{inv.invoice_number}</td>
                      <td className="p-4 text-[#111111]">{inv.customer_name || 'Walk-in Customer'}</td>
                      <td className="p-4 text-[#6F6F6A]">{inv.sales_channel || 'Point of Sale'}</td>
                      <td className="p-4 font-mono text-[11px] text-[#6F6F6A]">{inv.payment_mode}</td>
                      <td className="p-4 font-mono tabular-nums">₹{inv.subtotal.toFixed(2)}</td>
                      <td className="p-4 font-mono tabular-nums text-[#6F6F6A]">₹{(inv.cgst + inv.sgst).toFixed(2)}</td>
                      <td className="p-4 font-semibold font-mono tabular-nums text-[#111111]">
                        ₹{inv.total_amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => onPrintInvoice(inv)}
                          className="inline-flex items-center gap-1 bg-[#F7F7F5] border border-[#E6E6E0] hover:bg-[#111111] hover:text-white text-[#111111] px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors"
                        >
                          <Printer className="w-3 h-3" /> Receipt
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'held' && (
        <div className="bg-white border border-[#E8E8E3] rounded-2xl overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAFAF8] text-[#6F6F6A] font-medium uppercase tracking-wider text-[10px] border-b border-[#ECECE7]">
              <tr>
                <th className="p-4">Parked #</th>
                <th className="p-4">Customer</th>
                <th className="p-4">Items</th>
                <th className="p-4">Amount</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0F0EB]">
              {heldInvoices.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-10 text-[#8A8A84]">No held orders in queue.</td>
                </tr>
              ) : (
                heldInvoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-[#FAFAF8]">
                    <td className="p-4 font-mono font-semibold text-[#F95D3E]">{inv.invoice_number}</td>
                    <td className="p-4">{inv.customer_name || 'Walk-in Customer'}</td>
                    <td className="p-4 text-[#6F6F6A]">{inv.items?.length || 0} item(s)</td>
                    <td className="p-4 font-mono font-semibold">₹{inv.total_amount.toFixed(2)}</td>
                    <td className="p-4 text-right flex justify-end gap-2">
                      <button
                        onClick={() => onRecallHeldOrder(inv)}
                        className="inline-flex items-center gap-1 bg-[#111111] text-white px-2.5 py-1 rounded-lg text-[11px] font-medium"
                      >
                        <PlayCircle className="w-3 h-3" /> Recall
                      </button>
                      <button
                        onClick={() => handleDeleteHeld(inv.id)}
                        className="inline-flex items-center gap-1 bg-[#FFF1EE] text-[#F95D3E] px-2.5 py-1 rounded-lg text-[11px] font-medium"
                      >
                        <Trash2 className="w-3 h-3" /> Discard
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'credit_notes' && (
        <div className="bg-white border border-[#E8E8E3] rounded-2xl overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAFAF8] text-[#6F6F6A] font-medium uppercase tracking-wider text-[10px] border-b border-[#ECECE7]">
              <tr>
                <th className="p-4">Credit Note #</th>
                <th className="p-4">Original Invoice</th>
                <th className="p-4">Customer</th>
                <th className="p-4">Reason</th>
                <th className="p-4">Mode</th>
                <th className="p-4">Credit Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0F0EB]">
              {creditNotes.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-10 text-[#8A8A84]">No credit notes issued yet.</td>
                </tr>
              ) : (
                creditNotes.map((cn) => (
                  <tr key={cn.id} className="hover:bg-[#FAFAF8]">
                    <td className="p-4 font-mono font-semibold text-[#F95D3E]">{cn.credit_note_number}</td>
                    <td className="p-4 font-mono text-[#2F6BFF]">{cn.original_invoice_number}</td>
                    <td className="p-4">{cn.customer_name || 'Walk-in Customer'}</td>
                    <td className="p-4 text-[#6F6F6A]">{cn.return_reason}</td>
                    <td className="p-4 font-mono text-[10px] uppercase">{cn.refund_mode}</td>
                    <td className="p-4 font-semibold font-mono">₹{cn.refund_amount.toFixed(2)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'warranties' && (
        <div className="bg-white border border-[#E8E8E3] rounded-2xl overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAFAF8] text-[#6F6F6A] font-medium uppercase tracking-wider text-[10px] border-b border-[#ECECE7]">
              <tr>
                <th className="p-4">Serial / IMEI #</th>
                <th className="p-4">Item</th>
                <th className="p-4">Invoice #</th>
                <th className="p-4">Customer</th>
                <th className="p-4">Expires</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0F0EB]">
              {warranties.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-10 text-[#8A8A84]">No warranties recorded.</td>
                </tr>
              ) : (
                warranties.map((w) => (
                  <tr key={w.id} className="hover:bg-[#FAFAF8]">
                    <td className="p-4 font-mono font-semibold text-[#2F6BFF]">{w.serial_number}</td>
                    <td className="p-4 font-medium">{w.item_name}</td>
                    <td className="p-4 font-mono text-[#6F6F6A]">{w.invoice_number}</td>
                    <td className="p-4">{w.customer_name}</td>
                    <td className="p-4 font-mono text-[#6F6F6A]">{w.expiry_date?.slice(0, 10)}</td>
                    <td className="p-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-medium uppercase ${
                          w.status === 'ACTIVE' ? 'bg-[#ECFDF5] text-[#059669]' : 'bg-[#FEF3C7] text-[#B45309]'
                        }`}
                      >
                        {w.status}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      {w.status === 'ACTIVE' && (
                        <button
                          onClick={() => handleWarrantyStatus(w.id, 'CLAIMED')}
                          className="bg-[#F7F7F5] border border-[#E6E6E0] hover:bg-[#111111] hover:text-white px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors"
                        >
                          Log Claim
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {isCreditModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl border border-[#E6E6E0]">
            <div className="flex items-center justify-between pb-3 border-b border-[#ECECE7]">
              <h3 className="text-sm font-semibold text-[#111111]">Issue Credit Note</h3>
              <button onClick={() => setIsCreditModalOpen(false)} className="text-[#8A8A84] hover:text-[#111111]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleIssueCreditNote} className="py-4 flex flex-col gap-3 text-xs">
              <div>
                <label className="font-medium text-[#555550] block mb-1">Original Invoice Number *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. INV-00001"
                  value={cnForm.original_invoice_number}
                  onChange={(e) => setCnForm({ ...cnForm, original_invoice_number: e.target.value })}
                  className="w-full border border-[#E2E2DC] rounded-xl px-3 py-2 font-mono"
                />
              </div>
              <div>
                <label className="font-medium text-[#555550] block mb-1">Customer (optional)</label>
                <select
                  value={cnForm.customer_id}
                  onChange={(e) => setCnForm({ ...cnForm, customer_id: e.target.value })}
                  className="w-full border border-[#E2E2DC] rounded-xl px-3 py-2 bg-white"
                >
                  <option value="">Walk-in Customer</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-medium text-[#555550] block mb-1">Refund Amount (₹) *</label>
                  <input
                    type="number"
                    required
                    value={cnForm.refund_amount}
                    onChange={(e) => setCnForm({ ...cnForm, refund_amount: e.target.value })}
                    className="w-full border border-[#E2E2DC] rounded-xl px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="font-medium text-[#555550] block mb-1">Refund Mode</label>
                  <select
                    value={cnForm.refund_mode}
                    onChange={(e) => setCnForm({ ...cnForm, refund_mode: e.target.value })}
                    className="w-full border border-[#E2E2DC] rounded-xl px-2 py-2 bg-white"
                  >
                    <option value="STORE_CREDIT">Store Credit / Khata</option>
                    <option value="CASH">Cash Refund</option>
                    <option value="UPI">UPI Refund</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="font-medium text-[#555550] block mb-1">Restock Item</label>
                  <select
                    value={cnForm.restock_item_id}
                    onChange={(e) => setCnForm({ ...cnForm, restock_item_id: e.target.value })}
                    className="w-full border border-[#E2E2DC] rounded-xl px-2 py-2 bg-white"
                  >
                    <option value="">Do not restock</option>
                    {items.map((it) => (
                      <option key={it.id} value={it.id}>
                        {it.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-medium text-[#555550] block mb-1">Qty</label>
                  <input
                    type="number"
                    min="1"
                    value={cnForm.restock_qty}
                    onChange={(e) => setCnForm({ ...cnForm, restock_qty: e.target.value })}
                    className="w-full border border-[#E2E2DC] rounded-xl px-2 py-2"
                  />
                </div>
              </div>
              <div>
                <label className="font-medium text-[#555550] block mb-1">Return Reason *</label>
                <input
                  type="text"
                  required
                  value={cnForm.return_reason}
                  onChange={(e) => setCnForm({ ...cnForm, return_reason: e.target.value })}
                  className="w-full border border-[#E2E2DC] rounded-xl px-3 py-2"
                />
              </div>
              <button type="submit" className="mt-2 bg-[#111111] hover:bg-neutral-800 text-white font-medium py-2.5 rounded-xl">
                Create Credit Note
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
