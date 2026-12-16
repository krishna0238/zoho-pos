'use client';

import React, { useState } from 'react';
import { Plus, CheckCircle2, Truck, X, Building } from 'lucide-react';
import type { Vendor, PurchaseOrder, Item } from '@/types/pos';

interface PurchasesViewProps {
  vendors: Vendor[];
  purchaseOrders: PurchaseOrder[];
  items: Item[];
  selectedOutlet: number;
  onRefresh: () => void;
}

export default function PurchasesView({
  vendors,
  purchaseOrders,
  items,
  selectedOutlet,
  onRefresh,
}: PurchasesViewProps) {
  const [tab, setTab] = useState<'pos' | 'vendors'>('pos');
  const [isPoModalOpen, setIsPoModalOpen] = useState(false);
  const [isVendorModalOpen, setIsVendorModalOpen] = useState(false);

  const [poForm, setPoForm] = useState({
    vendor_id: vendors[0]?.id ? String(vendors[0].id) : '',
    item_id: items[0]?.id ? String(items[0].id) : '',
    quantity: '10',
    cost_rate: '',
    notes: '',
  });

  const [vendorForm, setVendorForm] = useState({
    name: '',
    contact_person: '',
    phone: '',
    email: '',
    gstin: '',
  });

  const handleCreatePO = async (e: React.FormEvent) => {
    e.preventDefault();
    const chosenItem = items.find((i) => String(i.id) === poForm.item_id);
    const res = await fetch('/api', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'create_purchase_order',
        outlet_id: selectedOutlet,
        vendor_id: Number(poForm.vendor_id || vendors[0]?.id),
        item_id: Number(poForm.item_id || items[0]?.id),
        quantity: Number(poForm.quantity),
        cost_rate: Number(poForm.cost_rate || chosenItem?.cost_price || 0),
        notes: poForm.notes,
      }),
    });
    if (res.ok) {
      setIsPoModalOpen(false);
      onRefresh();
    }
  };

  const handleReceivePO = async (poId: number) => {
    const res = await fetch('/api', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'receive_purchase_order', po_id: poId }),
    });
    if (res.ok) onRefresh();
  };

  const handleCreateVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'create_vendor',
        outlet_id: selectedOutlet,
        ...vendorForm,
      }),
    });
    if (res.ok) {
      setIsVendorModalOpen(false);
      setVendorForm({ name: '', contact_person: '', phone: '', email: '', gstin: '' });
      onRefresh();
    }
  };

  return (
    <div className="p-5 md:p-8 max-w-[1440px] w-full mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <span className="text-[11px] font-mono text-[#8A8A84] uppercase tracking-wider">Procurement</span>
          <h2 className="text-2xl font-semibold tracking-tight text-[#111111]">Purchases & Vendors</h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              const firstItem = items[0];
              setPoForm({
                vendor_id: vendors[0]?.id ? String(vendors[0].id) : '',
                item_id: firstItem?.id ? String(firstItem.id) : '',
                quantity: '10',
                cost_rate: firstItem ? String(firstItem.cost_price) : '',
                notes: '',
              });
              setIsPoModalOpen(true);
            }}
            className="bg-[#111111] hover:bg-neutral-800 text-white px-4 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> New Purchase Order
          </button>
          <button
            onClick={() => setIsVendorModalOpen(true)}
            className="bg-white border border-[#E6E6E0] hover:border-[#C8C8C2] text-[#111111] px-3.5 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5 text-[#2F6BFF]" /> New Vendor
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2 mb-5">
        <button
          onClick={() => setTab('pos')}
          className={`px-3.5 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 ${
            tab === 'pos' ? 'bg-[#111111] text-white' : 'bg-white border border-[#E6E6E0] text-[#555550]'
          }`}
        >
          <Truck className="w-3.5 h-3.5" /> Purchase Orders ({purchaseOrders.length})
        </button>
        <button
          onClick={() => setTab('vendors')}
          className={`px-3.5 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 ${
            tab === 'vendors' ? 'bg-[#111111] text-white' : 'bg-white border border-[#E6E6E0] text-[#555550]'
          }`}
        >
          <Building className="w-3.5 h-3.5" /> Vendors ({vendors.length})
        </button>
      </div>

      {tab === 'pos' && (
        <div className="bg-white border border-[#E8E8E3] rounded-2xl overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAFAF8] text-[#6F6F6A] font-medium uppercase tracking-wider text-[10px] border-b border-[#ECECE7]">
              <tr>
                <th className="p-4">PO #</th>
                <th className="p-4">Vendor</th>
                <th className="p-4">Items Ordered</th>
                <th className="p-4">Total Cost</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0F0EB]">
              {purchaseOrders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-10 text-[#8A8A84]">No purchase orders created yet.</td>
                </tr>
              ) : (
                purchaseOrders.map((po) => (
                  <tr key={po.id} className="hover:bg-[#FAFAF8]">
                    <td className="p-4 font-mono font-semibold text-[#111111]">{po.po_number}</td>
                    <td className="p-4 font-medium text-[#111111]">{po.vendor_name}</td>
                    <td className="p-4 text-[#6F6F6A]">
                      {po.items?.map((i) => `${i.item_name} (×${i.quantity})`).join(', ')}
                    </td>
                    <td className="p-4 font-mono tabular-nums font-semibold">
                      ₹{po.total_amount.toLocaleString('en-IN')}
                    </td>
                    <td className="p-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-medium uppercase ${
                          po.status === 'RECEIVED' ? 'bg-[#ECFDF5] text-[#059669]' : 'bg-[#FEF3C7] text-[#B45309]'
                        }`}
                      >
                        {po.status}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      {po.status === 'ISSUED' && (
                        <button
                          onClick={() => handleReceivePO(po.id)}
                          className="inline-flex items-center gap-1 bg-[#10B981] hover:bg-emerald-600 text-white px-2.5 py-1 rounded-lg text-[11px] font-medium"
                        >
                          <CheckCircle2 className="w-3 h-3" /> Receive Stock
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

      {tab === 'vendors' && (
        <div className="bg-white border border-[#E8E8E3] rounded-2xl overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAFAF8] text-[#6F6F6A] font-medium uppercase tracking-wider text-[10px] border-b border-[#ECECE7]">
              <tr>
                <th className="p-4">Vendor Name</th>
                <th className="p-4">Contact</th>
                <th className="p-4">Phone / Email</th>
                <th className="p-4">GSTIN</th>
                <th className="p-4 text-right">Payables Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0F0EB]">
              {vendors.map((v) => (
                <tr key={v.id} className="hover:bg-[#FAFAF8]">
                  <td className="p-4 font-medium text-[#111111]">{v.name}</td>
                  <td className="p-4 text-[#6F6F6A]">{v.contact_person || '—'}</td>
                  <td className="p-4 text-[#6F6F6A]">
                    <div>{v.phone}</div>
                    <div className="text-[10px] text-[#9B9B95]">{v.email}</div>
                  </td>
                  <td className="p-4 font-mono text-[#6F6F6A]">{v.gstin || 'Unregistered'}</td>
                  <td className="p-4 text-right font-mono font-semibold text-[#F95D3E]">
                    ₹{v.payables_balance.toLocaleString('en-IN')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {isPoModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl border border-[#E6E6E0]">
            <div className="flex items-center justify-between pb-3 border-b border-[#ECECE7]">
              <h3 className="text-sm font-semibold text-[#111111]">Create Purchase Order</h3>
              <button onClick={() => setIsPoModalOpen(false)} className="text-[#8A8A84] hover:text-[#111111]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreatePO} className="py-4 flex flex-col gap-3 text-xs">
              <div>
                <label className="font-medium text-[#555550] block mb-1">Vendor *</label>
                <select
                  required
                  value={poForm.vendor_id}
                  onChange={(e) => setPoForm({ ...poForm, vendor_id: e.target.value })}
                  className="w-full border border-[#E2E2DC] rounded-xl px-3 py-2 bg-white"
                >
                  {vendors.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-medium text-[#555550] block mb-1">Item *</label>
                <select
                  required
                  value={poForm.item_id}
                  onChange={(e) => {
                    const it = items.find((x) => String(x.id) === e.target.value);
                    setPoForm({
                      ...poForm,
                      item_id: e.target.value,
                      cost_rate: it ? String(it.cost_price) : poForm.cost_rate,
                    });
                  }}
                  className="w-full border border-[#E2E2DC] rounded-xl px-3 py-2 bg-white"
                >
                  {items.map((it) => (
                    <option key={it.id} value={it.id}>
                      {it.name} ({it.stock_on_hand} {it.unit})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-medium text-[#555550] block mb-1">Order Qty *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={poForm.quantity}
                    onChange={(e) => setPoForm({ ...poForm, quantity: e.target.value })}
                    className="w-full border border-[#E2E2DC] rounded-xl px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="font-medium text-[#555550] block mb-1">Unit Cost (₹) *</label>
                  <input
                    type="number"
                    required
                    value={poForm.cost_rate}
                    onChange={(e) => setPoForm({ ...poForm, cost_rate: e.target.value })}
                    className="w-full border border-[#E2E2DC] rounded-xl px-3 py-2 font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="font-medium text-[#555550] block mb-1">Notes</label>
                <input
                  type="text"
                  value={poForm.notes}
                  onChange={(e) => setPoForm({ ...poForm, notes: e.target.value })}
                  className="w-full border border-[#E2E2DC] rounded-xl px-3 py-2"
                />
              </div>
              <button type="submit" className="mt-2 bg-[#111111] hover:bg-neutral-800 text-white font-medium py-2.5 rounded-xl">
                Issue Purchase Order
              </button>
            </form>
          </div>
        </div>
      )}

      {isVendorModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl border border-[#E6E6E0]">
            <div className="flex items-center justify-between pb-3 border-b border-[#ECECE7]">
              <h3 className="text-sm font-semibold text-[#111111]">Add New Vendor</h3>
              <button onClick={() => setIsVendorModalOpen(false)} className="text-[#8A8A84] hover:text-[#111111]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateVendor} className="py-4 flex flex-col gap-3 text-xs">
              <div>
                <label className="font-medium text-[#555550] block mb-1">Vendor Name *</label>
                <input
                  type="text"
                  required
                  value={vendorForm.name}
                  onChange={(e) => setVendorForm({ ...vendorForm, name: e.target.value })}
                  className="w-full border border-[#E2E2DC] rounded-xl px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-medium text-[#555550] block mb-1">Contact Person</label>
                  <input
                    type="text"
                    value={vendorForm.contact_person}
                    onChange={(e) => setVendorForm({ ...vendorForm, contact_person: e.target.value })}
                    className="w-full border border-[#E2E2DC] rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-medium text-[#555550] block mb-1">Phone</label>
                  <input
                    type="text"
                    value={vendorForm.phone}
                    onChange={(e) => setVendorForm({ ...vendorForm, phone: e.target.value })}
                    className="w-full border border-[#E2E2DC] rounded-xl px-3 py-2"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-medium text-[#555550] block mb-1">Email</label>
                  <input
                    type="email"
                    value={vendorForm.email}
                    onChange={(e) => setVendorForm({ ...vendorForm, email: e.target.value })}
                    className="w-full border border-[#E2E2DC] rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-medium text-[#555550] block mb-1">GSTIN</label>
                  <input
                    type="text"
                    value={vendorForm.gstin}
                    onChange={(e) => setVendorForm({ ...vendorForm, gstin: e.target.value })}
                    className="w-full border border-[#E2E2DC] rounded-xl px-3 py-2 font-mono"
                  />
                </div>
              </div>
              <button type="submit" className="mt-2 bg-[#111111] hover:bg-neutral-800 text-white font-medium py-2.5 rounded-xl">
                Save Vendor
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
