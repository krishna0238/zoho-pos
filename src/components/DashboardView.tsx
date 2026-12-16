'use client';

import React, { useState } from 'react';
import {
  Calendar,
  ArrowUpRight,
  CheckCircle2,
  Circle,
  Package,
  AlertTriangle,
  ArrowRight,
  Truck,
  Sparkles,
} from 'lucide-react';
import type { Item, Invoice, Outlet } from '@/types/pos';

interface DashboardMetrics {
  currentOutlet?: Outlet;
  salesMetrics?: { invoice_count: number; total_sales: number; total_tax_collected: number };
  channelBreakdown?: Record<string, { orders: number; amount: number }>;
  dailySeries?: Array<{ day_label: string; day_date: string; total: number }>;
  receivables?: { total_receivables: number; total_credit_limit: number };
  topSellingItems?: Array<{ item_id: number; item_name: string; total_qty: number; total_revenue: number }>;
  inventoryMetrics?: { total_skus: number; total_units: number; inventory_valuation: number; cost_valuation: number };
  lowStockItems?: Item[];
  purchaseMetrics?: { total_pos: number; pending_pos: number; total_purchase_value: number };
  vendorPayables?: { total_payables: number };
  registers?: Array<{ id: number; status: string }>;
}

interface DashboardViewProps {
  metrics: DashboardMetrics | null;
  invoices: Invoice[];
  items: Item[];
  timeFilter: 'This Month' | 'Today' | 'This Quarter';
  setTimeFilter: (val: 'This Month' | 'Today' | 'This Quarter') => void;
  onNavigate: (submenu: 'inventory' | 'sales' | 'purchases' | 'customers' | 'pos_terminal') => void;
}

export default function DashboardView({
  metrics,
  invoices,
  items,
  timeFilter,
  setTimeFilter,
  onNavigate,
}: DashboardViewProps) {
  const [topTab, setTopTab] = useState<'dashboard' | 'getting_started'>('dashboard');
  const [pillTab, setPillTab] = useState<'sales' | 'inventory' | 'purchase'>('sales');

  const closedInvoices = invoices.filter((i) => i.order_status === 'CLOSED');
  const totalSales = metrics?.salesMetrics?.total_sales || 0;
  const totalTax = metrics?.salesMetrics?.total_tax_collected || 0;
  const totalReceivables = metrics?.receivables?.total_receivables || 0;
  const totalCreditLimit = Math.max(1, metrics?.receivables?.total_credit_limit || 1);
  const receivableRatio = Math.min(100, Math.round((totalReceivables / totalCreditLimit) * 100));
  const invValuation = metrics?.inventoryMetrics?.inventory_valuation || 0;

  const channels = metrics?.channelBreakdown || {
    'Point of Sale': { orders: closedInvoices.length, amount: totalSales },
    Commerce: { orders: 0, amount: 0 },
    'Direct Sales': { orders: 0, amount: 0 },
  };

  const dailySeries = metrics?.dailySeries || [];
  const maxChartVal = Math.max(18000, ...dailySeries.map((d) => d.total));

  const checklist = [
    {
      title: 'Storefront & GSTIN Profile',
      done: Boolean(metrics?.currentOutlet?.gstin),
      desc: 'Business address, GSTIN & thermal receipt footer configured.',
      actionLabel: 'Open POS',
      onClick: () => onNavigate('pos_terminal'),
    },
    {
      title: 'Catalog & Price List Sync',
      done: items.length > 0,
      desc: `${items.length} active SKUs tracked with HSN & GST slabs.`,
      actionLabel: 'View Items',
      onClick: () => onNavigate('inventory'),
    },
    {
      title: 'Counter Register Shift Active',
      done: Boolean(metrics?.registers?.some((r) => r.status === 'OPEN')),
      desc: 'Opening float verified for daily drawer reconciliation.',
      actionLabel: 'Start Billing',
      onClick: () => onNavigate('pos_terminal'),
    },
    {
      title: 'Sales & Tax Ledger Active',
      done: closedInvoices.length > 0,
      desc: `${closedInvoices.length} closed tax invoice(s) posted.`,
      actionLabel: 'View Ledger',
      onClick: () => onNavigate('sales'),
    },
  ];

  return (
    <div className="flex flex-col flex-1 p-5 md:p-8 max-w-[1440px] w-full mx-auto gap-6">
      {/* Editorial Header + Steep Metric Feed Controls */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-white border border-[#E6E6E0] text-[#555550]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
              Live Metric Catalog
            </span>
            <span className="text-[11px] text-[#8A8A84] font-mono">
              {metrics?.currentOutlet?.name || "bala's cafe"}
            </span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#111111]">
            Operations Overview
          </h1>
        </div>

        {/* Segmented Top Mode + Period Selector */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex bg-[#EEEEEA] p-1 rounded-xl border border-[#E4E4DF]">
            <button
              onClick={() => setTopTab('dashboard')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                topTab === 'dashboard'
                  ? 'bg-white text-[#111111] shadow-xs'
                  : 'text-[#6F6F6A] hover:text-[#111111]'
              }`}
            >
              Metrics Feed
            </button>
            <button
              onClick={() => setTopTab('getting_started')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                topTab === 'getting_started'
                  ? 'bg-white text-[#111111] shadow-xs'
                  : 'text-[#6F6F6A] hover:text-[#111111]'
              }`}
            >
              Getting Started
            </button>
          </div>

          <div className="flex items-center gap-2 bg-white border border-[#E6E6E0] px-3 py-1.5 rounded-xl text-xs font-medium text-[#111111] shadow-2xs">
            <Calendar className="w-3.5 h-3.5 text-[#6F6F6A]" />
            <select
              value={timeFilter}
              onChange={(e) => setTimeFilter(e.target.value as 'This Month' | 'Today' | 'This Quarter')}
              className="bg-transparent focus:outline-none cursor-pointer"
            >
              <option value="This Month">This Month</option>
              <option value="Today">Today</option>
              <option value="This Quarter">This Quarter</option>
            </select>
          </div>
        </div>
      </div>

      {topTab === 'getting_started' ? (
        <div className="bg-white border border-[#E8E8E3] rounded-2xl p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-semibold text-[#111111]">Workspace Onboarding</h2>
              <p className="text-xs text-[#6F6F6A] mt-0.5">
                Governed setup milestones for {metrics?.currentOutlet?.name || 'your storefront'}.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {checklist.map((step, idx) => (
              <div
                key={idx}
                className="border border-[#ECECE7] bg-[#FAFAF8] rounded-xl p-4 flex items-start justify-between gap-3 hover:border-[#D4D4CD] transition-colors"
              >
                <div className="flex items-start gap-3">
                  {step.done ? (
                    <CheckCircle2 className="w-5 h-5 text-[#10B981] shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="w-5 h-5 text-[#C8C8C2] shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="text-xs font-semibold text-[#111111]">{step.title}</div>
                    <div className="text-[11px] text-[#6F6F6A] mt-1">{step.desc}</div>
                  </div>
                </div>
                <button
                  onClick={step.onClick}
                  className="shrink-0 text-[11px] font-medium px-2.5 py-1 rounded-lg bg-white border border-[#E6E6E0] hover:bg-[#111111] hover:text-white transition-colors flex items-center gap-1"
                >
                  {step.actionLabel} <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <>
          {/* Steep KPI Strip (4 Governed Metric Tiles) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div
              onClick={() => onNavigate('sales')}
              className="bg-white border border-[#E8E8E3] hover:border-[#D2D2CA] rounded-2xl p-4 cursor-pointer transition-all group"
            >
              <div className="flex items-center justify-between text-[11px] text-[#6F6F6A] font-medium">
                <span>Gross Sales</span>
                <span className="px-1.5 py-0.5 rounded bg-[#FFF1EE] text-[#F95D3E] font-mono text-[10px]">
                  {closedInvoices.length} inv
                </span>
              </div>
              <div className="text-2xl font-semibold tracking-tight tabular-nums text-[#111111] mt-2">
                ₹{totalSales.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <div className="text-[11px] text-[#8A8A84] mt-1 flex items-center justify-between">
                <span>Tax: ₹{totalTax.toFixed(0)}</span>
                <ArrowUpRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            </div>

            <div
              onClick={() => onNavigate('customers')}
              className="bg-white border border-[#E8E8E3] hover:border-[#D2D2CA] rounded-2xl p-4 cursor-pointer transition-all group"
            >
              <div className="flex items-center justify-between text-[11px] text-[#6F6F6A] font-medium">
                <span>Outstanding Khata</span>
                <span className="px-1.5 py-0.5 rounded bg-[#EEF4FF] text-[#2F6BFF] font-mono text-[10px]">
                  {receivableRatio}% used
                </span>
              </div>
              <div className="text-2xl font-semibold tracking-tight tabular-nums text-[#111111] mt-2">
                ₹{totalReceivables.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </div>
              <div className="text-[11px] text-[#8A8A84] mt-1 flex items-center justify-between">
                <span>Limit: ₹{totalCreditLimit.toLocaleString('en-IN')}</span>
                <ArrowUpRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            </div>

            <div
              onClick={() => onNavigate('inventory')}
              className="bg-white border border-[#E8E8E3] hover:border-[#D2D2CA] rounded-2xl p-4 cursor-pointer transition-all group"
            >
              <div className="flex items-center justify-between text-[11px] text-[#6F6F6A] font-medium">
                <span>Inventory Valuation</span>
                <span className="px-1.5 py-0.5 rounded bg-[#ECFDF5] text-[#059669] font-mono text-[10px]">
                  {metrics?.inventoryMetrics?.total_skus || 0} SKUs
                </span>
              </div>
              <div className="text-2xl font-semibold tracking-tight tabular-nums text-[#111111] mt-2">
                ₹{invValuation.toLocaleString('en-IN')}
              </div>
              <div className="text-[11px] text-[#8A8A84] mt-1 flex items-center justify-between">
                <span>{metrics?.inventoryMetrics?.total_units || 0} units on hand</span>
                <ArrowUpRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            </div>

            <div
              onClick={() => onNavigate('inventory')}
              className="bg-white border border-[#E8E8E3] hover:border-[#D2D2CA] rounded-2xl p-4 cursor-pointer transition-all group"
            >
              <div className="flex items-center justify-between text-[11px] text-[#6F6F6A] font-medium">
                <span>Reorder Alerts</span>
                <span className="px-1.5 py-0.5 rounded bg-[#FEF3C7] text-[#D97706] font-mono text-[10px]">
                  Action
                </span>
              </div>
              <div className="text-2xl font-semibold tracking-tight tabular-nums text-[#111111] mt-2">
                {metrics?.lowStockItems?.length || 0}
              </div>
              <div className="text-[11px] text-[#8A8A84] mt-1 flex items-center justify-between">
                <span>Items at safety threshold</span>
                <ArrowUpRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            </div>
          </div>

          {/* Domain Pill Switcher */}
          <div className="flex items-center gap-2">
            {(['sales', 'inventory', 'purchase'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setPillTab(tab)}
                className={`px-4 py-1.5 rounded-full text-xs font-medium capitalize transition-all ${
                  pillTab === tab
                    ? 'bg-[#111111] text-white'
                    : 'bg-white border border-[#E6E6E0] text-[#555550] hover:border-[#C8C8C2]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* SALES VIEW */}
          {pillTab === 'sales' && (
            <>
              <div className="bg-white border border-[#E8E8E3] rounded-2xl p-6">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <button
                      onClick={() => onNavigate('sales')}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#111111] hover:text-[#F95D3E] transition-colors"
                    >
                      <span>Invoice Summary</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-[#8A8A84]" />
                    </button>
                    <p className="text-[11px] text-[#8A8A84] mt-0.5">
                      Daily invoice volume and sales channel attribution • {timeFilter}
                    </p>
                  </div>
                  <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-[#F7F7F5] border border-[#E8E8E3] text-[#555550]">
                    Governed Metric
                  </span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                  <div className="lg:col-span-8 flex flex-col">
                    <div className="relative h-48 w-full border-b border-[#EFEFEA] pl-10 flex items-end">
                      <div className="absolute left-0 top-0 bottom-0 flex flex-col justify-between text-[10px] text-[#9B9B95] font-mono">
                        <span>{Math.round(maxChartVal / 1000)}K</span>
                        <span>{Math.round((maxChartVal * 0.75) / 1000)}K</span>
                        <span>{Math.round((maxChartVal * 0.5) / 1000)}K</span>
                        <span>{Math.round((maxChartVal * 0.25) / 1000)}K</span>
                        <span>0</span>
                      </div>

                      {dailySeries.length === 0 ? (
                        <div className="w-full h-full flex items-center justify-center">
                          <div className="px-4 py-2.5 rounded-xl bg-[#FAFAF8] border border-[#EAEAE5] text-xs text-[#6F6F6A]">
                            No sales invoices recorded during this period.
                          </div>
                        </div>
                      ) : (
                        <div className="w-full h-full flex items-end gap-3 px-2 pt-4">
                          {dailySeries.map((pt, i) => {
                            const heightPct = Math.max(8, Math.round((pt.total / maxChartVal) * 100));
                            return (
                              <div key={i} className="flex-1 flex flex-col items-center justify-end h-full group">
                                <div className="text-[10px] font-mono text-[#111111] bg-[#F7F7F5] border border-[#E6E6E0] px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 mb-1.5 transition-opacity">
                                  ₹{Math.round(pt.total).toLocaleString('en-IN')}
                                </div>
                                <div
                                  style={{ height: `${heightPct}%` }}
                                  className="w-full max-w-[34px] bg-[#F95D3E] hover:bg-[#E0492B] rounded-t-lg transition-all"
                                  title={`${pt.day_label}: ₹${pt.total.toFixed(2)}`}
                                />
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div className="flex justify-between text-[10px] text-[#9B9B95] font-mono pt-2.5 pl-10">
                      {dailySeries.length > 0 ? (
                        dailySeries.map((pt, i) => <span key={i}>{pt.day_label}</span>)
                      ) : (
                        <>
                          <span>01</span>
                          <span>05</span>
                          <span>10</span>
                          <span>15</span>
                          <span>20</span>
                          <span>25</span>
                          <span>29</span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Steep Channel Breakdown Cards */}
                  <div className="lg:col-span-4 flex flex-col gap-3">
                    <div className="p-3.5 rounded-xl bg-[#FAFAF8] border border-[#ECECE7] flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#F95D3E]" />
                        <div>
                          <div className="text-xs font-semibold text-[#111111]">Point of Sale</div>
                          <div className="text-[11px] text-[#8A8A84]">
                            {channels['Point of Sale']?.orders || 0} orders
                          </div>
                        </div>
                      </div>
                      <div className="text-sm font-semibold tabular-nums font-mono text-[#111111]">
                        ₹{(channels['Point of Sale']?.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-[#FAFAF8] border border-[#ECECE7] flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#2F6BFF]" />
                        <div>
                          <div className="text-xs font-semibold text-[#111111]">Commerce</div>
                          <div className="text-[11px] text-[#8A8A84]">
                            {channels['Commerce']?.orders || 0} orders
                          </div>
                        </div>
                      </div>
                      <div className="text-sm font-semibold tabular-nums font-mono text-[#111111]">
                        ₹{(channels['Commerce']?.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-[#FAFAF8] border border-[#ECECE7] flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#10B981]" />
                        <div>
                          <div className="text-xs font-semibold text-[#111111]">Direct Sales</div>
                          <div className="text-[11px] text-[#8A8A84]">
                            {channels['Direct Sales']?.orders || 0} orders
                          </div>
                        </div>
                      </div>
                      <div className="text-sm font-semibold tabular-nums font-mono text-[#111111]">
                        ₹{(channels['Direct Sales']?.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Receivables Progress */}
                <div className="bg-white border border-[#E8E8E3] rounded-2xl p-6 flex flex-col justify-between">
                  <div>
                    <button
                      onClick={() => onNavigate('customers')}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#111111] hover:text-[#2F6BFF] mb-3"
                    >
                      <span>Outstanding Receivables</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-[#8A8A84]" />
                    </button>
                    <div className="text-2xl font-semibold font-mono tabular-nums text-[#111111]">
                      ₹{totalReceivables.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </div>
                    <p className="text-[11px] text-[#8A8A84] mt-1">Customer credit ledger utilization</p>
                  </div>

                  <div className="mt-6">
                    <div className="h-2 w-full bg-[#F1F1EC] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#2F6BFF] rounded-full transition-all"
                        style={{ width: `${receivableRatio}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[11px] text-[#6F6F6A] mt-2 font-mono">
                      <span>{receivableRatio}% utilized</span>
                      <span>Cap: ₹{totalCreditLimit.toLocaleString('en-IN')}</span>
                    </div>
                  </div>
                </div>

                {/* Top Selling Items */}
                <div className="bg-white border border-[#E8E8E3] rounded-2xl p-6 flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-4">
                    <button
                      onClick={() => onNavigate('inventory')}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#111111] hover:text-[#F95D3E]"
                    >
                      <span>Top Selling Items</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-[#8A8A84]" />
                    </button>
                    <span className="text-[11px] text-[#8A8A84] font-mono">{timeFilter}</span>
                  </div>

                  {!metrics?.topSellingItems || metrics.topSellingItems.length === 0 ? (
                    <div className="py-8 flex items-center justify-center">
                      <div className="bg-[#FAFAF8] border border-[#EAEAE5] px-5 py-3 rounded-xl text-xs text-[#6F6F6A]">
                        No sales items in this period
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {metrics.topSellingItems.map((it) => (
                        <div
                          key={it.item_id}
                          className="border border-[#ECECE7] bg-[#FAFAF8] p-3 rounded-xl flex flex-col justify-between"
                        >
                          <div className="text-xs font-medium text-[#111111] line-clamp-1">{it.item_name}</div>
                          <div className="flex justify-between items-center mt-2 text-[11px] font-mono">
                            <span className="text-[#6F6F6A]">{it.total_qty} sold</span>
                            <span className="font-semibold text-[#F95D3E]">
                              ₹{it.total_revenue.toLocaleString('en-IN')}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {/* INVENTORY PILL */}
          {pillTab === 'inventory' && (
            <div className="bg-white border border-[#E8E8E3] rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm font-semibold text-[#111111]">Stock Replenishment Queue</h3>
                  <p className="text-xs text-[#6F6F6A]">Items below configured safety reorder points</p>
                </div>
                <button
                  onClick={() => onNavigate('purchases')}
                  className="px-3.5 py-1.5 rounded-xl bg-[#111111] text-white text-xs font-medium hover:bg-neutral-800 transition-colors"
                >
                  Create Purchase Order
                </button>
              </div>
              {!metrics?.lowStockItems || metrics.lowStockItems.length === 0 ? (
                <p className="text-xs text-[#6F6F6A] py-6 text-center">All inventory levels are healthy.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {metrics.lowStockItems.map((it) => (
                    <div key={it.id} className="border border-[#FDE68A] bg-[#FFFBEB] rounded-xl p-4">
                      <div className="text-[10px] font-mono text-[#B45309]">{it.sku}</div>
                      <div className="text-xs font-semibold text-[#111111] mt-1">{it.name}</div>
                      <div className="flex justify-between text-[11px] font-mono mt-3 pt-2 border-t border-[#FDE68A]/60">
                        <span className="text-[#DC2626] font-semibold">
                          Left: {it.stock_on_hand} {it.unit}
                        </span>
                        <span className="text-[#6F6F6A]">Min: {it.reorder_point}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* PURCHASE PILL */}
          {pillTab === 'purchase' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white border border-[#E8E8E3] rounded-2xl p-5">
                <div className="text-xs text-[#6F6F6A] font-medium flex items-center gap-2">
                  <Truck className="w-4 h-4 text-[#2F6BFF]" /> Purchase Orders
                </div>
                <div className="text-2xl font-semibold font-mono text-[#111111] mt-2">
                  {metrics?.purchaseMetrics?.total_pos || 0}
                </div>
                <div className="text-[11px] text-[#D97706] mt-1 font-medium">
                  {metrics?.purchaseMetrics?.pending_pos || 0} pending receipt
                </div>
              </div>

              <div className="bg-white border border-[#E8E8E3] rounded-2xl p-5">
                <div className="text-xs text-[#6F6F6A] font-medium">Total Purchase Spend</div>
                <div className="text-2xl font-semibold font-mono text-[#111111] mt-2">
                  ₹{(metrics?.purchaseMetrics?.total_purchase_value || 0).toLocaleString('en-IN')}
                </div>
                <button
                  onClick={() => onNavigate('purchases')}
                  className="text-[11px] font-medium text-[#2F6BFF] hover:underline mt-1"
                >
                  Open Purchases →
                </button>
              </div>

              <div className="bg-white border border-[#E8E8E3] rounded-2xl p-5">
                <div className="text-xs text-[#6F6F6A] font-medium">Vendor Payables</div>
                <div className="text-2xl font-semibold font-mono text-[#F95D3E] mt-2">
                  ₹{(metrics?.vendorPayables?.total_payables || 0).toLocaleString('en-IN')}
                </div>
                <div className="text-[11px] text-[#8A8A84] mt-1">Outstanding supplier balances</div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
