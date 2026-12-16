'use client';

import React, { useState } from 'react';
import {
  FileText,
  Printer,
  BarChart2,
  Store,
  Lock,
  Unlock,
  CheckCircle2,
  Settings,
  X,
} from 'lucide-react';
import type { Invoice, PurchaseOrder, CreditNote, Register, Outlet } from '@/types/pos';

interface ReportsData {
  taxSummary: Array<{ gst_rate: number; taxable_value: number; total_tax: number; gross_total: number }>;
  paymentSummary: Array<{ payment_mode: string; txn_count: number; total_collected: number }>;
}

export function DocumentsView({
  invoices,
  purchaseOrders,
  creditNotes,
  onPrintInvoice,
}: {
  invoices: Invoice[];
  purchaseOrders: PurchaseOrder[];
  creditNotes: CreditNote[];
  onPrintInvoice: (inv: Invoice) => void;
}) {
  return (
    <div className="p-5 md:p-8 max-w-[1440px] w-full mx-auto">
      <span className="text-[11px] font-mono text-[#8A8A84] uppercase tracking-wider">Archive</span>
      <h2 className="text-2xl font-semibold tracking-tight text-[#111111] mb-6">Documents & Print History</h2>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white border border-[#E8E8E3] rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-[#111111] mb-3 flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#F95D3E]" /> Tax Invoices ({invoices.length})
          </h3>
          <div className="flex flex-col gap-2">
            {invoices.slice(0, 8).map((inv) => (
              <div
                key={inv.id}
                className="flex items-center justify-between border border-[#ECECE7] bg-[#FAFAF8] p-3 rounded-xl text-xs"
              >
                <div>
                  <div className="font-mono font-semibold text-[#111111]">{inv.invoice_number}</div>
                  <div className="text-[10px] text-[#6F6F6A] font-mono">₹{inv.total_amount.toFixed(2)}</div>
                </div>
                <button
                  onClick={() => onPrintInvoice(inv)}
                  className="bg-white border border-[#E6E6E0] hover:bg-[#111111] hover:text-white px-2.5 py-1 rounded-lg text-[11px] font-medium flex items-center gap-1 transition-colors"
                >
                  <Printer className="w-3 h-3" /> Print
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-[#E8E8E3] rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-[#111111] mb-3">Purchase Orders ({purchaseOrders.length})</h3>
          <div className="flex flex-col gap-2">
            {purchaseOrders.map((po) => (
              <div
                key={po.id}
                className="flex items-center justify-between border border-[#ECECE7] bg-[#FAFAF8] p-3 rounded-xl text-xs"
              >
                <div>
                  <div className="font-mono font-semibold text-[#111111]">{po.po_number}</div>
                  <div className="text-[10px] text-[#6F6F6A]">{po.vendor_name}</div>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white border border-[#E6E6E0]">
                  {po.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-[#E8E8E3] rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-[#111111] mb-3">Credit Notes ({creditNotes.length})</h3>
          <div className="flex flex-col gap-2">
            {creditNotes.length === 0 ? (
              <p className="text-xs text-[#8A8A84]">No credit notes recorded.</p>
            ) : (
              creditNotes.map((cn) => (
                <div
                  key={cn.id}
                  className="flex items-center justify-between border border-[#ECECE7] bg-[#FAFAF8] p-3 rounded-xl text-xs"
                >
                  <div>
                    <div className="font-mono font-semibold text-[#F95D3E]">{cn.credit_note_number}</div>
                    <div className="text-[10px] text-[#6F6F6A]">Ref: {cn.original_invoice_number}</div>
                  </div>
                  <span className="font-mono font-semibold">₹{cn.refund_amount}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ReportsView({ reports }: { reports: ReportsData | null }) {
  return (
    <div className="p-5 md:p-8 max-w-[1440px] w-full mx-auto">
      <div className="flex items-center gap-2 mb-1">
        <span className="text-[11px] font-mono text-[#8A8A84] uppercase tracking-wider">Intelligence</span>
      </div>
      <h2 className="text-2xl font-semibold tracking-tight text-[#111111] mb-6 flex items-center gap-2">
        <BarChart2 className="w-5 h-5 text-[#F95D3E]" /> Analytics & GST Reports
      </h2>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E8E8E3] rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-[#ECECE7] font-semibold text-sm text-[#111111]">
            GST Slab Breakdown (GSTR-1)
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAFAF8] text-[#6F6F6A] font-medium uppercase tracking-wider text-[10px] border-b border-[#ECECE7]">
              <tr>
                <th className="p-3.5">GST Slab</th>
                <th className="p-3.5">Taxable Value</th>
                <th className="p-3.5">CGST + SGST</th>
                <th className="p-3.5">Gross Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0F0EB]">
              {!reports?.taxSummary?.length ? (
                <tr>
                  <td colSpan={4} className="text-center py-8 text-[#8A8A84]">No tax data yet.</td>
                </tr>
              ) : (
                reports.taxSummary.map((row, idx) => (
                  <tr key={idx}>
                    <td className="p-3.5 font-mono font-semibold">{row.gst_rate}%</td>
                    <td className="p-3.5 font-mono tabular-nums">₹{row.taxable_value.toFixed(2)}</td>
                    <td className="p-3.5 font-mono tabular-nums text-[#6F6F6A]">₹{row.total_tax.toFixed(2)}</td>
                    <td className="p-3.5 font-mono tabular-nums font-semibold text-[#111111]">
                      ₹{row.gross_total.toFixed(2)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="bg-white border border-[#E8E8E3] rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-[#ECECE7] font-semibold text-sm text-[#111111]">
            Collection by Payment Tender
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAFAF8] text-[#6F6F6A] font-medium uppercase tracking-wider text-[10px] border-b border-[#ECECE7]">
              <tr>
                <th className="p-3.5">Tender Mode</th>
                <th className="p-3.5">Transactions</th>
                <th className="p-3.5 text-right">Amount Collected</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0F0EB]">
              {!reports?.paymentSummary?.length ? (
                <tr>
                  <td colSpan={3} className="text-center py-8 text-[#8A8A84]">No collections yet.</td>
                </tr>
              ) : (
                reports.paymentSummary.map((row, idx) => (
                  <tr key={idx}>
                    <td className="p-3.5 font-mono text-[11px] font-medium">{row.payment_mode}</td>
                    <td className="p-3.5">{row.txn_count}</td>
                    <td className="p-3.5 text-right font-mono tabular-nums font-semibold">
                      ₹{row.total_collected.toFixed(2)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function SalesChannelsView({
  outlets,
  selectedOutlet,
  onSelectOutlet,
  registers,
  onRefresh,
  onOpenPos,
}: {
  outlets: Outlet[];
  selectedOutlet: number;
  onSelectOutlet: (id: number) => void;
  registers: Register[];
  onRefresh: () => void;
  onOpenPos: () => void;
}) {
  const [closeModalReg, setCloseModalReg] = useState<Register | null>(null);
  const [closingCash, setClosingCash] = useState('');
  const [openModalReg, setOpenModalReg] = useState<Register | null>(null);
  const [cashierName, setCashierName] = useState('');
  const [openingCash, setOpeningCash] = useState('1000');

  const handleCloseRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!closeModalReg) return;
    await fetch('/api', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'close_register',
        register_id: closeModalReg.id,
        closing_cash: Number(closingCash),
      }),
    });
    setCloseModalReg(null);
    onRefresh();
  };

  const handleOpenRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!openModalReg) return;
    await fetch('/api', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'open_register',
        register_id: openModalReg.id,
        cashier_name: cashierName,
        opening_cash: Number(openingCash),
      }),
    });
    setOpenModalReg(null);
    onRefresh();
  };

  return (
    <div className="p-5 md:p-8 max-w-[1440px] w-full mx-auto">
      <span className="text-[11px] font-mono text-[#8A8A84] uppercase tracking-wider">Channels & Registers</span>
      <h2 className="text-2xl font-semibold tracking-tight text-[#111111] mb-6">
        Sales Channels & Shift Registers
      </h2>

      <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6F6F6A] mb-3">
        Active Cash Registers
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
        {registers.map((reg) => (
          <div key={reg.id} className="bg-white border border-[#E8E8E3] rounded-2xl p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-sm font-semibold text-[#111111]">{reg.name}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-medium uppercase ${
                    reg.status === 'OPEN' ? 'bg-[#ECFDF5] text-[#059669]' : 'bg-[#F4F4F0] text-[#6F6F6A]'
                  }`}
                >
                  {reg.status}
                </span>
              </div>
              <div className="text-xs text-[#6F6F6A]">Cashier: {reg.current_cashier}</div>
              <div className="grid grid-cols-2 gap-3 mt-4 pt-3 border-t border-[#F0F0EB] text-xs font-mono">
                <div>
                  <span className="text-[10px] text-[#8A8A84] block">Opening Float</span>
                  <span className="font-semibold">₹{reg.opening_cash.toFixed(2)}</span>
                </div>
                <div>
                  <span className="text-[10px] text-[#8A8A84] block">
                    {reg.status === 'OPEN' ? 'Expected Cash Drawer' : 'Closed Cash'}
                  </span>
                  <span className="font-semibold text-[#2F6BFF]">
                    ₹{(reg.status === 'OPEN' ? reg.expected_cash || reg.opening_cash : reg.closing_cash).toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-[#F0F0EB] flex gap-2">
              {reg.status === 'OPEN' ? (
                <>
                  <button
                    onClick={onOpenPos}
                    className="flex-1 py-2 bg-[#111111] hover:bg-neutral-800 text-white rounded-xl text-xs font-medium"
                  >
                    Open Register
                  </button>
                  <button
                    onClick={() => {
                      setCloseModalReg(reg);
                      setClosingCash(String(reg.expected_cash || reg.opening_cash));
                    }}
                    className="px-3.5 py-2 border border-[#FECACA] bg-[#FFF1EE] text-[#F95D3E] rounded-xl text-xs font-medium flex items-center gap-1"
                  >
                    <Lock className="w-3 h-3" /> Close Shift
                  </button>
                </>
              ) : (
                <button
                  onClick={() => {
                    setOpenModalReg(reg);
                    setCashierName(reg.current_cashier);
                  }}
                  className="flex-1 py-2 bg-[#10B981] text-white rounded-xl text-xs font-medium flex items-center justify-center gap-1"
                >
                  <Unlock className="w-3 h-3" /> Open Shift
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6F6F6A] mb-3">
        Storefront Ecosystems
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {outlets.map((o) => {
          const isActive = o.id === selectedOutlet;
          return (
            <div
              key={o.id}
              className={`bg-white border rounded-2xl p-5 flex flex-col justify-between ${
                isActive ? 'border-[#111111] ring-1 ring-[#111111]/10' : 'border-[#E8E8E3]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] font-mono uppercase text-[#8A8A84]">{o.type.replace('_', ' ')}</span>
                  {isActive && <CheckCircle2 className="w-4 h-4 text-[#10B981]" />}
                </div>
                <div className="text-sm font-semibold text-[#111111] flex items-center gap-2">
                  <Store className="w-4 h-4 text-[#F95D3E]" /> {o.name}
                </div>
                <div className="text-xs text-[#6F6F6A] mt-1">{o.address}</div>
                <div className="text-[11px] font-mono text-[#8A8A84] mt-1">GSTIN: {o.gstin}</div>
              </div>

              <button
                onClick={() => onSelectOutlet(o.id)}
                disabled={isActive}
                className={`mt-4 py-2 rounded-xl text-xs font-medium ${
                  isActive
                    ? 'bg-[#F7F7F5] text-[#6F6F6A] cursor-default'
                    : 'bg-[#111111] hover:bg-neutral-800 text-white'
                }`}
              >
                {isActive ? 'Active Storefront' : 'Switch Ecosystem'}
              </button>
            </div>
          );
        })}
      </div>

      {closeModalReg && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl border border-[#E6E6E0]">
            <div className="flex justify-between items-center pb-3 border-b border-[#ECECE7]">
              <h3 className="text-sm font-semibold">Close Shift: {closeModalReg.name}</h3>
              <button onClick={() => setCloseModalReg(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCloseRegister} className="py-4 flex flex-col gap-3 text-xs">
              <div>
                Expected Cash: <strong className="font-mono">₹{(closeModalReg.expected_cash || 0).toFixed(2)}</strong>
              </div>
              <div>
                <label className="font-medium block mb-1">Actual Counted Cash (₹)</label>
                <input
                  type="number"
                  step="any"
                  required
                  value={closingCash}
                  onChange={(e) => setClosingCash(e.target.value)}
                  className="w-full border border-[#E2E2DC] rounded-xl px-3 py-2 font-mono"
                />
              </div>
              <button type="submit" className="bg-[#F95D3E] text-white font-medium py-2.5 rounded-xl">
                Confirm Close Register
              </button>
            </form>
          </div>
        </div>
      )}

      {openModalReg && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl border border-[#E6E6E0]">
            <div className="flex justify-between items-center pb-3 border-b border-[#ECECE7]">
              <h3 className="text-sm font-semibold">Open Shift: {openModalReg.name}</h3>
              <button onClick={() => setOpenModalReg(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleOpenRegister} className="py-4 flex flex-col gap-3 text-xs">
              <div>
                <label className="font-medium block mb-1">Cashier Name</label>
                <input
                  type="text"
                  required
                  value={cashierName}
                  onChange={(e) => setCashierName(e.target.value)}
                  className="w-full border border-[#E2E2DC] rounded-xl px-3 py-2"
                />
              </div>
              <div>
                <label className="font-medium block mb-1">Opening Cash Float (₹)</label>
                <input
                  type="number"
                  required
                  value={openingCash}
                  onChange={(e) => setOpeningCash(e.target.value)}
                  className="w-full border border-[#E2E2DC] rounded-xl px-3 py-2 font-mono"
                />
              </div>
              <button type="submit" className="bg-[#10B981] text-white font-medium py-2.5 rounded-xl">
                Open Counter Shift
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export function SettingsModal({
  outlet,
  onClose,
  onSaved,
}: {
  outlet?: Outlet;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    name: outlet?.name || '',
    address: outlet?.address || '',
    phone: outlet?.phone || '',
    gstin: outlet?.gstin || '',
    receipt_footer: outlet?.receipt_footer || '',
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!outlet) return;
    const res = await fetch('/api', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'update_outlet_settings',
        outlet_id: outlet.id,
        ...form,
      }),
    });
    if (res.ok) {
      onSaved();
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl border border-[#E6E6E0]">
        <div className="flex items-center justify-between pb-3 border-b border-[#ECECE7]">
          <h3 className="text-sm font-semibold text-[#111111] flex items-center gap-2">
            <Settings className="w-4 h-4 text-[#F95D3E]" /> Store & Receipt Settings
          </h3>
          <button onClick={onClose} className="text-[#8A8A84] hover:text-[#111111]">
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSave} className="py-4 flex flex-col gap-3 text-xs">
          <div>
            <label className="font-medium text-[#555550] block mb-1">Store Display Name</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full border border-[#E2E2DC] rounded-xl px-3 py-2"
            />
          </div>
          <div>
            <label className="font-medium text-[#555550] block mb-1">GSTIN</label>
            <input
              type="text"
              value={form.gstin}
              onChange={(e) => setForm({ ...form, gstin: e.target.value })}
              className="w-full border border-[#E2E2DC] rounded-xl px-3 py-2 font-mono"
            />
          </div>
          <div>
            <label className="font-medium text-[#555550] block mb-1">Phone</label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full border border-[#E2E2DC] rounded-xl px-3 py-2"
            />
          </div>
          <div>
            <label className="font-medium text-[#555550] block mb-1">Address</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full border border-[#E2E2DC] rounded-xl px-3 py-2"
            />
          </div>
          <div>
            <label className="font-medium text-[#555550] block mb-1">Thermal Receipt Footer</label>
            <textarea
              rows={2}
              value={form.receipt_footer}
              onChange={(e) => setForm({ ...form, receipt_footer: e.target.value })}
              className="w-full border border-[#E2E2DC] rounded-xl px-3 py-2"
            />
          </div>
          <button type="submit" className="mt-2 bg-[#111111] hover:bg-neutral-800 text-white font-medium py-2.5 rounded-xl">
            Save Store Settings
          </button>
        </form>
      </div>
    </div>
  );
}
