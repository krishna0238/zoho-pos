'use client';

import React, { useState } from 'react';
import { Plus, Banknote, Award, X, Search } from 'lucide-react';
import type { Customer } from '@/types/pos';

interface CustomersViewProps {
  customers: Customer[];
  selectedOutlet: number;
  onRefresh: () => void;
}

export default function CustomersView({ customers, selectedOutlet, onRefresh }: CustomersViewProps) {
  const [search, setSearch] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [collectTarget, setCollectTarget] = useState<Customer | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMode, setPayMode] = useState('CASH');
  const [payNote, setPayNote] = useState('');

  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    gstin: '',
    credit_limit: '50000',
  });

  const filtered = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      (c.phone && c.phone.includes(search)) ||
      (c.gstin && c.gstin.toLowerCase().includes(search.toLowerCase()))
  );

  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'create_customer',
        outlet_id: selectedOutlet,
        ...form,
        credit_limit: Number(form.credit_limit),
      }),
    });
    if (res.ok) {
      setIsAddOpen(false);
      setForm({ name: '', phone: '', email: '', gstin: '', credit_limit: '50000' });
      onRefresh();
    }
  };

  const handleCollectPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!collectTarget) return;
    const res = await fetch('/api', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'collect_customer_payment',
        outlet_id: selectedOutlet,
        customer_id: collectTarget.id,
        amount: Number(payAmount),
        payment_mode: payMode,
        reference_note: payNote,
      }),
    });
    if (res.ok) {
      setCollectTarget(null);
      setPayAmount('');
      setPayNote('');
      onRefresh();
    }
  };

  return (
    <div className="p-5 md:p-8 max-w-[1440px] w-full mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <span className="text-[11px] font-mono text-[#8A8A84] uppercase tracking-wider">Directory</span>
          <h2 className="text-2xl font-semibold tracking-tight text-[#111111]">Customers & Perks</h2>
        </div>

        <button
          onClick={() => setIsAddOpen(true)}
          className="bg-[#111111] hover:bg-neutral-800 text-white px-4 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" /> New Customer
        </button>
      </div>

      <div className="flex items-center justify-between mb-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-[#8A8A84]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer name, phone, or GSTIN..."
            className="w-full bg-white border border-[#E6E6E0] rounded-xl pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:border-[#111111]"
          />
        </div>
      </div>

      <div className="bg-white border border-[#E8E8E3] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAFAF8] text-[#6F6F6A] font-medium uppercase tracking-wider text-[10px] border-b border-[#ECECE7]">
              <tr>
                <th className="p-4">Customer Name</th>
                <th className="p-4">Contact</th>
                <th className="p-4">GSTIN</th>
                <th className="p-4">Perks</th>
                <th className="p-4">Credit Limit</th>
                <th className="p-4">Receivables (Khata)</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0F0EB]">
              {filtered.map((c) => (
                <tr key={c.id} className="hover:bg-[#FAFAF8]">
                  <td className="p-4 font-medium text-[#111111]">{c.name}</td>
                  <td className="p-4 text-[#6F6F6A]">
                    <div>{c.phone || '—'}</div>
                    <div className="text-[10px] text-[#9B9B95]">{c.email}</div>
                  </td>
                  <td className="p-4 font-mono text-[#6F6F6A]">{c.gstin || 'Unregistered'}</td>
                  <td className="p-4">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F3E8FF] text-[#7E22CE] font-mono text-[11px] font-medium">
                      <Award className="w-3 h-3" /> {c.loyalty_points} pts
                    </span>
                  </td>
                  <td className="p-4 font-mono text-[#6F6F6A]">₹{c.credit_limit.toLocaleString('en-IN')}</td>
                  <td className="p-4 font-mono font-semibold tabular-nums">
                    <span className={c.outstanding_receivables > 0 ? 'text-[#F95D3E]' : 'text-[#059669]'}>
                      ₹{c.outstanding_receivables.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    {c.outstanding_receivables > 0 && (
                      <button
                        onClick={() => {
                          setCollectTarget(c);
                          setPayAmount(String(c.outstanding_receivables));
                        }}
                        className="inline-flex items-center gap-1 bg-[#10B981] hover:bg-emerald-600 text-white px-2.5 py-1 rounded-lg text-[11px] font-medium"
                      >
                        <Banknote className="w-3 h-3" /> Collect Khata
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {isAddOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl border border-[#E6E6E0]">
            <div className="flex items-center justify-between pb-3 border-b border-[#ECECE7]">
              <h3 className="text-sm font-semibold text-[#111111]">Add Customer</h3>
              <button onClick={() => setIsAddOpen(false)} className="text-[#8A8A84] hover:text-[#111111]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddCustomer} className="py-4 flex flex-col gap-3 text-xs">
              <div>
                <label className="font-medium text-[#555550] block mb-1">Full / Business Name *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full border border-[#E2E2DC] rounded-xl px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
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
                  <label className="font-medium text-[#555550] block mb-1">Email</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full border border-[#E2E2DC] rounded-xl px-3 py-2"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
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
                  <label className="font-medium text-[#555550] block mb-1">Credit Limit (₹)</label>
                  <input
                    type="number"
                    value={form.credit_limit}
                    onChange={(e) => setForm({ ...form, credit_limit: e.target.value })}
                    className="w-full border border-[#E2E2DC] rounded-xl px-3 py-2 font-mono"
                  />
                </div>
              </div>
              <button type="submit" className="mt-2 bg-[#111111] hover:bg-neutral-800 text-white font-medium py-2.5 rounded-xl">
                Save Customer
              </button>
            </form>
          </div>
        </div>
      )}

      {collectTarget && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl border border-[#E6E6E0]">
            <div className="flex items-center justify-between pb-3 border-b border-[#ECECE7]">
              <h3 className="text-sm font-semibold text-[#111111]">Collect Khata Payment</h3>
              <button onClick={() => setCollectTarget(null)} className="text-[#8A8A84] hover:text-[#111111]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCollectPayment} className="py-4 flex flex-col gap-3 text-xs">
              <div className="font-medium text-[#111111]">{collectTarget.name}</div>
              <div className="text-[#F95D3E] font-mono">
                Balance Due: ₹{collectTarget.outstanding_receivables.toLocaleString('en-IN')}
              </div>
              <div>
                <label className="font-medium text-[#555550] block mb-1">Amount Collected (₹) *</label>
                <input
                  type="number"
                  step="any"
                  required
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="w-full border border-[#E2E2DC] rounded-xl px-3 py-2 font-mono"
                />
              </div>
              <div>
                <label className="font-medium text-[#555550] block mb-1">Payment Mode</label>
                <select
                  value={payMode}
                  onChange={(e) => setPayMode(e.target.value)}
                  className="w-full border border-[#E2E2DC] rounded-xl px-2 py-2 bg-white"
                >
                  <option value="CASH">Cash</option>
                  <option value="UPI">UPI / QR</option>
                  <option value="CARD">Card</option>
                  <option value="NEFT">Bank Transfer</option>
                </select>
              </div>
              <div>
                <label className="font-medium text-[#555550] block mb-1">Reference Note</label>
                <input
                  type="text"
                  value={payNote}
                  onChange={(e) => setPayNote(e.target.value)}
                  placeholder="Receipt / UTR #"
                  className="w-full border border-[#E2E2DC] rounded-xl px-3 py-2"
                />
              </div>
              <button type="submit" className="bg-[#10B981] hover:bg-emerald-600 text-white font-medium py-2.5 rounded-xl">
                Confirm Payment
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
