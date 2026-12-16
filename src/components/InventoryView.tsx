'use client';

import React, { useState } from 'react';
import { Package, Plus, AlertTriangle, Search, SlidersHorizontal, X, Receipt } from 'lucide-react';
import type { Item, Outlet } from '@/types/pos';

interface InventoryViewProps {
  items: Item[];
  currentOutlet?: Outlet;
  selectedOutlet: number;
  onRefresh: () => void;
  onOpenPos: () => void;
}

export default function InventoryView({
  items,
  currentOutlet,
  selectedOutlet,
  onRefresh,
  onOpenPos,
}: InventoryViewProps) {
  const [subTab, setSubTab] = useState<'all_items' | 'low_stock'>('all_items');
  const [search, setSearch] = useState('');
  const [isNewItemOpen, setIsNewItemOpen] = useState(false);
  const [adjustTarget, setAdjustTarget] = useState<Item | null>(null);
  const [adjustQty, setAdjustQty] = useState<number>(0);

  const [newItem, setNewItem] = useState({
    name: '',
    category_name: 'General',
    sku: '',
    barcode: '',
    hsn_or_sac: '',
    gst_rate: 18,
    cost_price: '',
    selling_price: '',
    stock_on_hand: '',
    unit: 'pcs',
    reorder_point: 5,
    track_serial: currentOutlet?.type === 'electronics' ? 1 : 0,
    condition: 'new',
  });

  const lowStockItems = items.filter((it) => it.stock_on_hand <= it.reorder_point);
  const displayList = (subTab === 'low_stock' ? lowStockItems : items).filter(
    (it) =>
      it.name.toLowerCase().includes(search.toLowerCase()) ||
      (it.sku && it.sku.toLowerCase().includes(search.toLowerCase())) ||
      (it.barcode && it.barcode.includes(search))
  );

  const handleCreateItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'create_item',
        outlet_id: selectedOutlet,
        ...newItem,
        cost_price: Number(newItem.cost_price),
        selling_price: Number(newItem.selling_price),
        stock_on_hand: Number(newItem.stock_on_hand),
        reorder_point: Number(newItem.reorder_point),
      }),
    });
    if (res.ok) {
      setIsNewItemOpen(false);
      setNewItem({
        name: '',
        category_name: 'General',
        sku: '',
        barcode: '',
        hsn_or_sac: '',
        gst_rate: 18,
        cost_price: '',
        selling_price: '',
        stock_on_hand: '',
        unit: 'pcs',
        reorder_point: 5,
        track_serial: currentOutlet?.type === 'electronics' ? 1 : 0,
        condition: 'new',
      });
      onRefresh();
    }
  };

  const handleAdjustStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustTarget) return;
    const res = await fetch('/api', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'adjust_stock',
        item_id: adjustTarget.id,
        adjustment_qty: Number(adjustQty),
      }),
    });
    if (res.ok) {
      setAdjustTarget(null);
      setAdjustQty(0);
      onRefresh();
    }
  };

  return (
    <div className="p-5 md:p-8 max-w-[1440px] w-full mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <span className="text-[11px] font-mono text-[#8A8A84] uppercase tracking-wider">Catalog</span>
          <h2 className="text-2xl font-semibold tracking-tight text-[#111111]">Inventory & Items</h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsNewItemOpen(true)}
            className="bg-[#111111] hover:bg-neutral-800 text-white px-4 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> New Item
          </button>
          <button
            onClick={onOpenPos}
            className="bg-white border border-[#E6E6E0] hover:border-[#C8C8C2] text-[#111111] px-3.5 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5"
          >
            <Receipt className="w-3.5 h-3.5 text-[#F95D3E]" /> Open POS
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSubTab('all_items')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 transition-colors ${
              subTab === 'all_items'
                ? 'bg-[#111111] text-white'
                : 'bg-white border border-[#E6E6E0] text-[#555550]'
            }`}
          >
            <Package className="w-3.5 h-3.5" /> All Items ({items.length})
          </button>
          <button
            onClick={() => setSubTab('low_stock')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 transition-colors ${
              subTab === 'low_stock'
                ? 'bg-[#F95D3E] text-white'
                : 'bg-white border border-[#E6E6E0] text-[#555550]'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" /> Low Stock ({lowStockItems.length})
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-[#8A8A84]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by name, SKU, or barcode..."
            className="w-full bg-white border border-[#E6E6E0] rounded-xl pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:border-[#111111]"
          />
        </div>
      </div>

      <div className="bg-white border border-[#E8E8E3] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAFAF8] text-[#6F6F6A] font-medium uppercase tracking-wider text-[10px] border-b border-[#ECECE7]">
              <tr>
                <th className="p-4">Item Name</th>
                <th className="p-4">Category</th>
                <th className="p-4">SKU / Barcode</th>
                <th className="p-4">HSN</th>
                <th className="p-4">Stock on Hand</th>
                <th className="p-4">Price</th>
                <th className="p-4">GST</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0F0EB]">
              {displayList.map((it) => (
                <tr key={it.id} className="hover:bg-[#FAFAF8] transition-colors">
                  <td className="p-4">
                    <div className="font-medium text-[#111111]">{it.name}</div>
                    {it.track_serial === 1 && (
                      <span className="inline-block mt-1 text-[10px] text-[#2F6BFF] bg-[#EEF4FF] px-1.5 py-0.5 rounded font-mono">
                        Serial / IMEI
                      </span>
                    )}
                  </td>
                  <td className="p-4 text-[#6F6F6A]">{it.category_name || 'General'}</td>
                  <td className="p-4 font-mono text-[#6F6F6A]">
                    <div>{it.sku}</div>
                    {it.barcode && <div className="text-[10px] text-[#9B9B95]">{it.barcode}</div>}
                  </td>
                  <td className="p-4 font-mono text-[#6F6F6A]">{it.hsn_or_sac || '—'}</td>
                  <td className="p-4 font-mono">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                        it.stock_on_hand <= it.reorder_point
                          ? 'bg-[#FFF1EE] text-[#F95D3E]'
                          : 'bg-[#ECFDF5] text-[#059669]'
                      }`}
                    >
                      {it.stock_on_hand} {it.unit}
                    </span>
                  </td>
                  <td className="p-4 font-mono tabular-nums">
                    <div className="font-semibold text-[#111111]">₹{it.selling_price.toLocaleString('en-IN')}</div>
                    <div className="text-[10px] text-[#9B9B95]">Cost ₹{it.cost_price.toLocaleString('en-IN')}</div>
                  </td>
                  <td className="p-4 text-[#6F6F6A] font-mono">{it.gst_rate}%</td>
                  <td className="p-4 text-right">
                    <button
                      onClick={() => {
                        setAdjustTarget(it);
                        setAdjustQty(0);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F7F7F5] border border-[#E6E6E0] hover:bg-[#111111] hover:text-white text-[#111111] font-medium text-[11px] transition-colors"
                    >
                      <SlidersHorizontal className="w-3 h-3" /> Adjust
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* NEW ITEM MODAL */}
      {isNewItemOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-lg w-full shadow-2xl border border-[#E6E6E0] max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#ECECE7]">
              <h3 className="text-sm font-semibold text-[#111111]">New Inventory Item</h3>
              <button onClick={() => setIsNewItemOpen(false)} className="text-[#8A8A84] hover:text-[#111111]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateItem} className="flex flex-col gap-3 py-4 text-xs">
              <div>
                <label className="font-medium text-[#555550] block mb-1">Item Title *</label>
                <input
                  type="text"
                  required
                  value={newItem.name}
                  onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                  className="w-full border border-[#E2E2DC] rounded-xl px-3 py-2 focus:outline-none focus:border-[#111111]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-medium text-[#555550] block mb-1">SKU Code *</label>
                  <input
                    type="text"
                    required
                    value={newItem.sku}
                    onChange={(e) => setNewItem({ ...newItem, sku: e.target.value })}
                    className="w-full border border-[#E2E2DC] rounded-xl px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="font-medium text-[#555550] block mb-1">Category</label>
                  <input
                    type="text"
                    value={newItem.category_name}
                    onChange={(e) => setNewItem({ ...newItem, category_name: e.target.value })}
                    className="w-full border border-[#E2E2DC] rounded-xl px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-medium text-[#555550] block mb-1">Barcode</label>
                  <input
                    type="text"
                    value={newItem.barcode}
                    onChange={(e) => setNewItem({ ...newItem, barcode: e.target.value })}
                    className="w-full border border-[#E2E2DC] rounded-xl px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="font-medium text-[#555550] block mb-1">HSN / SAC</label>
                  <input
                    type="text"
                    value={newItem.hsn_or_sac}
                    onChange={(e) => setNewItem({ ...newItem, hsn_or_sac: e.target.value })}
                    className="w-full border border-[#E2E2DC] rounded-xl px-3 py-2 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-medium text-[#555550] block mb-1">Cost Price (₹) *</label>
                  <input
                    type="number"
                    required
                    value={newItem.cost_price}
                    onChange={(e) => setNewItem({ ...newItem, cost_price: e.target.value })}
                    className="w-full border border-[#E2E2DC] rounded-xl px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="font-medium text-[#555550] block mb-1">Selling Price (₹) *</label>
                  <input
                    type="number"
                    required
                    value={newItem.selling_price}
                    onChange={(e) => setNewItem({ ...newItem, selling_price: e.target.value })}
                    className="w-full border border-[#E2E2DC] rounded-xl px-3 py-2 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-medium text-[#555550] block mb-1">Opening Stock *</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={newItem.stock_on_hand}
                    onChange={(e) => setNewItem({ ...newItem, stock_on_hand: e.target.value })}
                    className="w-full border border-[#E2E2DC] rounded-xl px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="font-medium text-[#555550] block mb-1">Unit</label>
                  <select
                    value={newItem.unit}
                    onChange={(e) => setNewItem({ ...newItem, unit: e.target.value })}
                    className="w-full border border-[#E2E2DC] rounded-xl px-2 py-2 bg-white"
                  >
                    <option value="pcs">pcs</option>
                    <option value="m">meters (m)</option>
                    <option value="sq.ft">sq.ft</option>
                    <option value="kg">kg</option>
                    <option value="box">box</option>
                  </select>
                </div>
                <div>
                  <label className="font-medium text-[#555550] block mb-1">GST %</label>
                  <input
                    type="number"
                    value={newItem.gst_rate}
                    onChange={(e) => setNewItem({ ...newItem, gst_rate: Number(e.target.value) })}
                    className="w-full border border-[#E2E2DC] rounded-xl px-3 py-2 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 items-center pt-1">
                <div>
                  <label className="font-medium text-[#555550] block mb-1">Reorder Point</label>
                  <input
                    type="number"
                    value={newItem.reorder_point}
                    onChange={(e) => setNewItem({ ...newItem, reorder_point: Number(e.target.value) })}
                    className="w-full border border-[#E2E2DC] rounded-xl px-3 py-2 font-mono"
                  />
                </div>
                <label className="flex items-center gap-2 pt-4 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newItem.track_serial === 1}
                    onChange={(e) => setNewItem({ ...newItem, track_serial: e.target.checked ? 1 : 0 })}
                  />
                  <span className="font-medium text-[#111111]">Track Serial / IMEI</span>
                </label>
              </div>

              <button
                type="submit"
                className="mt-2 bg-[#111111] hover:bg-neutral-800 text-white font-medium py-2.5 rounded-xl text-xs"
              >
                Save Item
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ADJUST STOCK MODAL */}
      {adjustTarget && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl border border-[#E6E6E0]">
            <div className="flex items-center justify-between pb-3 border-b border-[#ECECE7]">
              <h3 className="text-sm font-semibold text-[#111111]">Adjust Stock</h3>
              <button onClick={() => setAdjustTarget(null)} className="text-[#8A8A84] hover:text-[#111111]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAdjustStock} className="py-4 flex flex-col gap-3 text-xs">
              <div className="font-medium text-[#111111]">{adjustTarget.name}</div>
              <div className="text-[#6F6F6A] font-mono">
                Current: <strong>{adjustTarget.stock_on_hand} {adjustTarget.unit}</strong>
              </div>
              <div>
                <label className="font-medium text-[#555550] block mb-1">Delta (+ add, - deduct)</label>
                <input
                  type="number"
                  step="any"
                  required
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(Number(e.target.value))}
                  className="w-full border border-[#E2E2DC] rounded-xl px-3 py-2 font-mono"
                />
              </div>
              <button type="submit" className="bg-[#111111] hover:bg-neutral-800 text-white font-medium py-2.5 rounded-xl">
                Apply Adjustment
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
