'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Building2,
  ShoppingCart,
  Package,
  BarChart2,
  Search,
  Bell,
  Settings,
  Home,
  FileText,
  Users,
  Folder,
  Printer,
  X,
  Receipt,
  Menu,
  AlertTriangle,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import DashboardView from '@/components/DashboardView';
import InventoryView from '@/components/InventoryView';
import SalesView from '@/components/SalesView';
import PurchasesView from '@/components/PurchasesView';
import CustomersView from '@/components/CustomersView';
import PosTerminalView from '@/components/PosTerminalView';
import {
  DocumentsView,
  ReportsView,
  SalesChannelsView,
  SettingsModal,
} from '@/components/ReportsAndChannelsView';
import type {
  Outlet,
  Item,
  Customer,
  Vendor,
  Invoice,
  CreditNote,
  PurchaseOrder,
  Register,
  WarrantyRecord,
  CartItem,
} from '@/types/pos';

export default function SteepInspiredPOSWorkspace() {
  const [activePrimaryMenu, setActivePrimaryMenu] = useState<'business' | 'sales_channels' | 'reports'>('business');
  const [activeSubMenu, setActiveSubMenu] = useState<
    'home' | 'inventory' | 'sales' | 'purchases' | 'customers' | 'documents' | 'pos_terminal'
  >('home');
  const [timeFilter, setTimeFilter] = useState<'This Month' | 'Today' | 'This Quarter'>('This Month');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Master Data
  const [outlets, setOutlets] = useState<Outlet[]>([]);
  const [selectedOutlet, setSelectedOutlet] = useState<number>(1);
  const [items, setItems] = useState<Item[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [creditNotes, setCreditNotes] = useState<CreditNote[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);
  const [registers, setRegisters] = useState<Register[]>([]);
  const [warranties, setWarranties] = useState<WarrantyRecord[]>([]);
  const [reports, setReports] = useState<any>(null);
  const [metrics, setMetrics] = useState<any>(null);

  // POS Register State
  const [cart, setCart] = useState<CartItem[]>([]);
  const [heldInvoiceId, setHeldInvoiceId] = useState<number | null>(null);

  // Modals
  const [lastInvoice, setLastInvoice] = useState<any>(null);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);
  const [receiptFormat, setReceiptFormat] = useState<'thermal_80mm' | 'a4_tax_invoice'>('thermal_80mm');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');

  const fetchData = useCallback(async () => {
    try {
      const [dashRes, itemsRes, custRes, vendRes, invRes, cnRes, poRes, regRes, warRes, repRes] =
        await Promise.all([
          fetch(`/api?resource=dashboard&outlet_id=${selectedOutlet}&time_filter=${encodeURIComponent(timeFilter)}`),
          fetch(`/api?resource=items&outlet_id=${selectedOutlet}`),
          fetch(`/api?resource=customers&outlet_id=${selectedOutlet}`),
          fetch(`/api?resource=vendors&outlet_id=${selectedOutlet}`),
          fetch(`/api?resource=invoices&outlet_id=${selectedOutlet}`),
          fetch(`/api?resource=credit_notes&outlet_id=${selectedOutlet}`),
          fetch(`/api?resource=purchase_orders&outlet_id=${selectedOutlet}`),
          fetch(`/api?resource=registers&outlet_id=${selectedOutlet}`),
          fetch(`/api?resource=warranties&outlet_id=${selectedOutlet}`),
          fetch(`/api?resource=reports&outlet_id=${selectedOutlet}`),
        ]);

      const [dashData, itemsData, custData, vendData, invData, cnData, poData, regData, warData, repData] =
        await Promise.all([
          dashRes.json(),
          itemsRes.json(),
          custRes.json(),
          vendRes.json(),
          invRes.json(),
          cnRes.json(),
          poRes.json(),
          regRes.json(),
          warRes.json(),
          repRes.json(),
        ]);

      setMetrics(dashData);
      setOutlets(dashData.outlets || []);
      setItems(Array.isArray(itemsData) ? itemsData : []);
      setCustomers(Array.isArray(custData) ? custData : []);
      setVendors(Array.isArray(vendData) ? vendData : []);
      setInvoices(Array.isArray(invData) ? invData : []);
      setCreditNotes(Array.isArray(cnData) ? cnData : []);
      setPurchaseOrders(Array.isArray(poData) ? poData : []);
      setRegisters(Array.isArray(regData) ? regData : []);
      setWarranties(Array.isArray(warData) ? warData : []);
      setReports(repData);
    } catch (e) {
      console.error(e);
    }
  }, [selectedOutlet, timeFilter]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const currentOutlet = outlets.find((o) => o.id === selectedOutlet);
  const lowStockCount = metrics?.lowStockItems?.length || 0;

  const openPrintInvoice = (inv: Invoice) => {
    setLastInvoice({
      invoice_number: inv.invoice_number,
      outlet_name: currentOutlet?.name,
      outlet_address: currentOutlet?.address,
      outlet_phone: currentOutlet?.phone,
      outlet_gstin: currentOutlet?.gstin,
      receipt_footer: currentOutlet?.receipt_footer,
      customer_name: inv.customer_name || 'Walk-in Retail Customer',
      customer_phone: inv.customer_phone || 'N/A',
      customer_gstin: inv.customer_gstin || 'Unregistered',
      subtotal: inv.subtotal,
      cgst: inv.cgst,
      sgst: inv.sgst,
      discount: inv.discount_amount,
      totalAmount: inv.total_amount,
      tenderSummary: inv.payment_mode,
      date: inv.created_at,
      items: (inv.items || []).map((it) => ({
        name: it.item_name,
        quantity: it.quantity,
        rate: it.rate,
        gst_rate: it.gst_rate,
        serial_number: it.serial_number,
      })),
    });
    setIsReceiptModalOpen(true);
  };

  const handleRecallHeldOrder = (inv: Invoice) => {
    setHeldInvoiceId(inv.id);
    setCart(
      (inv.items || []).map((it) => ({
        item_id: it.item_id,
        name: it.item_name,
        rate: it.rate,
        gst_rate: it.gst_rate,
        quantity: it.quantity,
        unit: 'pcs',
        track_serial: it.serial_number ? 1 : 0,
        serial_number: it.serial_number || '',
      }))
    );
    setActivePrimaryMenu('business');
    setActiveSubMenu('pos_terminal');
  };

  const handleNavClick = (sub: typeof activeSubMenu) => {
    setActivePrimaryMenu('business');
    setActiveSubMenu(sub);
    setMobileNavOpen(false);
  };

  const globalResults = globalQuery.trim()
    ? {
        items: items.filter(
          (i) =>
            i.name.toLowerCase().includes(globalQuery.toLowerCase()) ||
            i.sku.toLowerCase().includes(globalQuery.toLowerCase())
        ),
        invoices: invoices.filter((inv) =>
          inv.invoice_number.toLowerCase().includes(globalQuery.toLowerCase())
        ),
        customers: customers.filter((c) =>
          c.name.toLowerCase().includes(globalQuery.toLowerCase())
        ),
      }
    : null;

  const currentBreadcrumb =
    activePrimaryMenu === 'sales_channels'
      ? 'Sales Channels & Registers'
      : activePrimaryMenu === 'reports'
      ? 'Analytics & GST Reports'
      : activeSubMenu === 'pos_terminal'
      ? 'POS Counter Register'
      : activeSubMenu.replace('_', ' ');

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#F7F7F5] font-sans antialiased text-[#111111]">
      {/* ================= STEEP-STYLE CLEAN WARM-STONE SIDEBAR ================= */}
      {sidebarOpen && (
        <aside className="hidden md:flex w-64 bg-[#F2F2EE] flex-col justify-between py-5 px-3.5 border-r border-[#E6E6E0] shrink-0">
          <div className="flex flex-col gap-5">
            {/* Brand + Store Identity */}
            <div className="px-2 flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="h-7 w-7 rounded-lg bg-[#111111] flex items-center justify-center text-white font-bold text-xs relative shrink-0">
                  P
                  <span className="h-2 w-2 rounded-full bg-[#F95D3E] absolute -top-0.5 -right-0.5 border border-[#F2F2EE]" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold tracking-tight text-[#111111] truncate">
                    {currentOutlet?.name || "bala's cafe"}
                  </div>
                  <div className="text-[10px] text-[#7A7A75] font-mono">POS Workspace</div>
                </div>
              </div>
              <button
                onClick={() => setSidebarOpen(false)}
                title="Collapse Sidebar"
                className="text-[#8A8A84] hover:text-[#111111] p-1 rounded-lg hover:bg-white/60"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            </div>

            {/* Primary CTA: Launch POS Counter */}
            <button
              onClick={() => handleNavClick('pos_terminal')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                activePrimaryMenu === 'business' && activeSubMenu === 'pos_terminal'
                  ? 'bg-[#F95D3E] text-white shadow-xs'
                  : 'bg-[#111111] hover:bg-neutral-800 text-white shadow-2xs'
              }`}
            >
              <span className="flex items-center gap-2">
                <Receipt className="w-4 h-4" />
                Launch POS Counter
              </span>
              <span className="text-[10px] font-mono opacity-75">POS</span>
            </button>

            {/* Section: Business Modules */}
            <div className="flex flex-col gap-0.5">
              <div className="text-[10px] font-medium uppercase tracking-wider text-[#8A8A84] px-3 pb-1.5">
                Business
              </div>

              {(
                [
                  { id: 'home', label: 'Home', icon: Home },
                  { id: 'inventory', label: 'Inventory', icon: Package },
                  { id: 'sales', label: 'Sales', icon: ShoppingCart },
                  { id: 'purchases', label: 'Purchases', icon: Folder },
                  { id: 'customers', label: 'Customers & Perks', icon: Users },
                  { id: 'documents', label: 'Documents', icon: FileText },
                ] as const
              ).map((nav) => {
                const Icon = nav.icon;
                const active = activePrimaryMenu === 'business' && activeSubMenu === nav.id;
                return (
                  <button
                    key={nav.id}
                    onClick={() => handleNavClick(nav.id)}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs transition-all ${
                      active
                        ? 'bg-white text-[#111111] font-semibold shadow-2xs border border-[#E6E6E0]'
                        : 'text-[#5C5C57] hover:text-[#111111] hover:bg-white/60 font-medium'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${active ? 'text-[#F95D3E]' : 'text-[#8A8A84]'}`} />
                    <span>{nav.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Section: Channels & Analytics */}
            <div className="flex flex-col gap-0.5 pt-2 border-t border-[#E6E6E0]">
              <div className="text-[10px] font-medium uppercase tracking-wider text-[#8A8A84] px-3 pb-1.5">
                Ecosystem
              </div>
              <button
                onClick={() => setActivePrimaryMenu('sales_channels')}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs transition-all ${
                  activePrimaryMenu === 'sales_channels'
                    ? 'bg-white text-[#111111] font-semibold shadow-2xs border border-[#E6E6E0]'
                    : 'text-[#5C5C57] hover:text-[#111111] hover:bg-white/60 font-medium'
                }`}
              >
                <Building2
                  className={`w-4 h-4 ${activePrimaryMenu === 'sales_channels' ? 'text-[#2F6BFF]' : 'text-[#8A8A84]'}`}
                />
                <span>Sales Channels</span>
              </button>

              <button
                onClick={() => setActivePrimaryMenu('reports')}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs transition-all ${
                  activePrimaryMenu === 'reports'
                    ? 'bg-white text-[#111111] font-semibold shadow-2xs border border-[#E6E6E0]'
                    : 'text-[#5C5C57] hover:text-[#111111] hover:bg-white/60 font-medium'
                }`}
              >
                <BarChart2
                  className={`w-4 h-4 ${activePrimaryMenu === 'reports' ? 'text-[#10B981]' : 'text-[#8A8A84]'}`}
                />
                <span>Reports & GST</span>
              </button>
            </div>
          </div>

          {/* Bottom Clean Trial / Plan Pill Card */}
          <div className="bg-white border border-[#E6E6E0] rounded-2xl p-3.5 text-xs">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-semibold text-[#111111]">Premium Trial</span>
              <span className="h-2 w-2 rounded-full bg-[#10B981]" />
            </div>
            <p className="text-[11px] text-[#6F6F6A] mb-3">All retail & GST modules active.</p>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setIsSettingsOpen(true)}
                className="flex-1 py-1.5 px-2 bg-[#111111] hover:bg-neutral-800 rounded-lg text-[11px] font-medium text-white transition-colors"
              >
                Settings
              </button>
              <button
                onClick={() => setActivePrimaryMenu('sales_channels')}
                className="flex-1 py-1.5 px-2 bg-[#F7F7F5] border border-[#E6E6E0] hover:bg-[#EEEEEA] rounded-lg text-[11px] font-medium text-[#111111] transition-colors"
              >
                Registers
              </button>
            </div>
          </div>
        </aside>
      )}

      {/* ================= MAIN WORKSPACE AREA ================= */}
      <div className="flex-1 flex flex-col overflow-hidden bg-[#F7F7F5]">
        {/* Top Context Header (Steep Floating Bar) */}
        <header className="h-14 bg-[#F7F7F5]/90 backdrop-blur-md border-b border-[#E6E6E0] px-4 md:px-8 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileNavOpen(true)} className="md:hidden p-1.5 rounded-lg bg-white border border-[#E6E6E0]">
              <Menu className="w-4 h-4 text-[#111111]" />
            </button>
            {!sidebarOpen && (
              <button
                onClick={() => setSidebarOpen(true)}
                title="Expand Sidebar"
                className="hidden md:flex p-1.5 rounded-lg bg-white border border-[#E6E6E0] text-[#555550] hover:text-[#111111]"
              >
                <PanelLeftOpen className="w-4 h-4" />
              </button>
            )}
            <div className="flex items-center gap-2 text-xs">
              <span className="text-[#8A8A84] hidden sm:inline">
                {currentOutlet?.name || "bala's cafe"}
              </span>
              <span className="text-[#C8C8C2] hidden sm:inline">/</span>
              <span className="font-semibold text-[#111111] capitalize">{currentBreadcrumb}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsSearchOpen(true)}
              className="flex items-center gap-2 bg-white border border-[#E6E6E0] hover:border-[#C8C8C2] px-3 py-1.5 rounded-xl text-xs text-[#6F6F6A] transition-colors"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Search catalog, invoices...</span>
              <span className="text-[10px] font-mono bg-[#F7F7F5] border border-[#E6E6E0] px-1.5 rounded hidden md:inline">
                ⌘K
              </span>
            </button>

            <button
              onClick={() => setIsNotifOpen((n) => !n)}
              title="Reorder Alerts"
              className="relative p-2 bg-white border border-[#E6E6E0] hover:border-[#C8C8C2] rounded-xl text-[#555550] hover:text-[#111111]"
            >
              <Bell className="w-4 h-4" />
              {lowStockCount > 0 && (
                <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-[#F95D3E] text-white text-[9px] font-mono font-bold flex items-center justify-center">
                  {lowStockCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setIsSettingsOpen(true)}
              title="Store Settings"
              className="p-2 bg-white border border-[#E6E6E0] hover:border-[#C8C8C2] rounded-xl text-[#555550] hover:text-[#111111]"
            >
              <Settings className="w-4 h-4" />
            </button>

            <button
              onClick={() => handleNavClick('pos_terminal')}
              className="md:hidden bg-[#111111] text-white px-3 py-1.5 rounded-xl text-xs font-semibold"
            >
              POS
            </button>
          </div>
        </header>

        {/* Mobile Drawer */}
        {mobileNavOpen && (
          <div className="fixed inset-0 z-50 bg-black/40 flex md:hidden">
            <div className="w-64 bg-[#F2F2EE] text-[#111111] p-4 flex flex-col justify-between h-full border-r border-[#E6E6E0]">
              <div className="flex flex-col gap-1.5 text-xs">
                <div className="flex items-center justify-between pb-3 border-b border-[#E6E6E0] mb-2">
                  <span className="font-semibold text-sm">{currentOutlet?.name}</span>
                  <button onClick={() => setMobileNavOpen(false)}>
                    <X className="w-5 h-5" />
                  </button>
                </div>
                {(['home', 'inventory', 'sales', 'purchases', 'customers', 'documents', 'pos_terminal'] as const).map(
                  (m) => (
                    <button
                      key={m}
                      onClick={() => handleNavClick(m)}
                      className="text-left px-3 py-2 rounded-xl hover:bg-white capitalize font-medium"
                    >
                      {m.replace('_', ' ')}
                    </button>
                  )
                )}
                <button
                  onClick={() => {
                    setActivePrimaryMenu('sales_channels');
                    setMobileNavOpen(false);
                  }}
                  className="text-left px-3 py-2 rounded-xl hover:bg-white font-medium"
                >
                  Sales Channels & Registers
                </button>
                <button
                  onClick={() => {
                    setActivePrimaryMenu('reports');
                    setMobileNavOpen(false);
                  }}
                  className="text-left px-3 py-2 rounded-xl hover:bg-white font-medium"
                >
                  Reports & GST
                </button>
              </div>
              <button
                onClick={() => {
                  setMobileNavOpen(false);
                  setIsSettingsOpen(true);
                }}
                className="py-2 bg-[#111111] text-white rounded-xl text-xs font-medium"
              >
                Store Settings
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 flex flex-col overflow-y-auto">
          {activePrimaryMenu === 'sales_channels' && (
            <SalesChannelsView
              outlets={outlets}
              selectedOutlet={selectedOutlet}
              onSelectOutlet={(id) => {
                setSelectedOutlet(id);
                setCart([]);
              }}
              registers={registers}
              onRefresh={fetchData}
              onOpenPos={() => handleNavClick('pos_terminal')}
            />
          )}

          {activePrimaryMenu === 'reports' && <ReportsView reports={reports} />}

          {activePrimaryMenu === 'business' && activeSubMenu === 'home' && (
            <DashboardView
              metrics={metrics}
              invoices={invoices}
              items={items}
              timeFilter={timeFilter}
              setTimeFilter={setTimeFilter}
              onNavigate={(sub) => setActiveSubMenu(sub)}
            />
          )}

          {activePrimaryMenu === 'business' && activeSubMenu === 'inventory' && (
            <InventoryView
              items={items}
              currentOutlet={currentOutlet}
              selectedOutlet={selectedOutlet}
              onRefresh={fetchData}
              onOpenPos={() => setActiveSubMenu('pos_terminal')}
            />
          )}

          {activePrimaryMenu === 'business' && activeSubMenu === 'sales' && (
            <SalesView
              invoices={invoices}
              creditNotes={creditNotes}
              warranties={warranties}
              items={items}
              customers={customers}
              selectedOutlet={selectedOutlet}
              onRefresh={fetchData}
              onPrintInvoice={openPrintInvoice}
              onRecallHeldOrder={handleRecallHeldOrder}
            />
          )}

          {activePrimaryMenu === 'business' && activeSubMenu === 'purchases' && (
            <PurchasesView
              vendors={vendors}
              purchaseOrders={purchaseOrders}
              items={items}
              selectedOutlet={selectedOutlet}
              onRefresh={fetchData}
            />
          )}

          {activePrimaryMenu === 'business' && activeSubMenu === 'customers' && (
            <CustomersView
              customers={customers}
              selectedOutlet={selectedOutlet}
              onRefresh={fetchData}
            />
          )}

          {activePrimaryMenu === 'business' && activeSubMenu === 'documents' && (
            <DocumentsView
              invoices={invoices}
              purchaseOrders={purchaseOrders}
              creditNotes={creditNotes}
              onPrintInvoice={openPrintInvoice}
            />
          )}

          {activePrimaryMenu === 'business' && activeSubMenu === 'pos_terminal' && (
            <PosTerminalView
              items={items}
              customers={customers}
              currentOutlet={currentOutlet}
              selectedOutlet={selectedOutlet}
              cart={cart}
              setCart={setCart}
              heldInvoiceId={heldInvoiceId}
              setHeldInvoiceId={setHeldInvoiceId}
              onBackHome={() => setActiveSubMenu('home')}
              onRefresh={fetchData}
              onInvoiceCompleted={(invData) => {
                setLastInvoice(invData);
                setIsReceiptModalOpen(true);
              }}
            />
          )}
        </main>
      </div>

      {/* ================= LOW STOCK NOTIFICATIONS POPOVER ================= */}
      {isNotifOpen && (
        <div className="fixed top-16 right-6 z-50 bg-white border border-[#E6E6E0] rounded-2xl shadow-2xl p-4 w-80">
          <div className="flex items-center justify-between pb-2.5 border-b border-[#ECECE7] mb-2.5">
            <span className="text-xs font-semibold flex items-center gap-1.5 text-[#111111]">
              <AlertTriangle className="w-4 h-4 text-[#F95D3E]" /> Low Stock Alerts ({lowStockCount})
            </span>
            <button onClick={() => setIsNotifOpen(false)}>
              <X className="w-4 h-4 text-[#8A8A84]" />
            </button>
          </div>
          {lowStockCount === 0 ? (
            <p className="text-xs text-[#8A8A84] py-3">All stock levels look healthy.</p>
          ) : (
            <div className="flex flex-col gap-2 max-h-60 overflow-y-auto">
              {metrics.lowStockItems.map((it: Item) => (
                <div
                  key={it.id}
                  onClick={() => {
                    setIsNotifOpen(false);
                    handleNavClick('inventory');
                  }}
                  className="p-2.5 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-xs cursor-pointer hover:bg-[#FEF3C7]"
                >
                  <div className="font-medium text-[#111111]">{it.name}</div>
                  <div className="text-[11px] font-mono text-[#DC2626] mt-0.5">
                    Left: {it.stock_on_hand} {it.unit} (Min: {it.reorder_point})
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ================= GLOBAL SEARCH MODAL ================= */}
      {isSearchOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-start justify-center pt-20 p-4">
          <div className="bg-white rounded-2xl p-5 max-w-lg w-full shadow-2xl border border-[#E6E6E0]">
            <div className="flex items-center gap-2.5 pb-3 border-b border-[#ECECE7]">
              <Search className="w-4 h-4 text-[#8A8A84]" />
              <input
                autoFocus
                type="text"
                value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
                placeholder="Search items, SKU, invoice #, or customer..."
                className="flex-1 text-xs focus:outline-none"
              />
              <button onClick={() => setIsSearchOpen(false)}>
                <X className="w-4 h-4 text-[#8A8A84]" />
              </button>
            </div>
            {globalResults && (
              <div className="mt-3 max-h-72 overflow-y-auto flex flex-col gap-3 text-xs">
                {globalResults.items.length > 0 && (
                  <div>
                    <div className="text-[10px] font-semibold uppercase text-[#8A8A84] mb-1">Items</div>
                    {globalResults.items.map((it) => (
                      <div
                        key={it.id}
                        onClick={() => {
                          setIsSearchOpen(false);
                          handleNavClick('inventory');
                        }}
                        className="p-2 hover:bg-[#FAFAF8] rounded-xl cursor-pointer flex justify-between"
                      >
                        <span>{it.name}</span>
                        <span className="font-mono font-semibold">₹{it.selling_price}</span>
                      </div>
                    ))}
                  </div>
                )}
                {globalResults.invoices.length > 0 && (
                  <div>
                    <div className="text-[10px] font-semibold uppercase text-[#8A8A84] mb-1">Invoices</div>
                    {globalResults.invoices.map((inv) => (
                      <div
                        key={inv.id}
                        onClick={() => {
                          setIsSearchOpen(false);
                          openPrintInvoice(inv);
                        }}
                        className="p-2 hover:bg-[#FAFAF8] rounded-xl cursor-pointer flex justify-between"
                      >
                        <span className="font-mono font-semibold text-[#2F6BFF]">{inv.invoice_number}</span>
                        <span className="font-mono">₹{inv.total_amount.toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                )}
                {globalResults.customers.length > 0 && (
                  <div>
                    <div className="text-[10px] font-semibold uppercase text-[#8A8A84] mb-1">Customers</div>
                    {globalResults.customers.map((c) => (
                      <div
                        key={c.id}
                        onClick={() => {
                          setIsSearchOpen(false);
                          handleNavClick('customers');
                        }}
                        className="p-2 hover:bg-[#FAFAF8] rounded-xl cursor-pointer flex justify-between"
                      >
                        <span>{c.name}</span>
                        <span className="font-mono text-[#6F6F6A]">{c.phone}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= SETTINGS MODAL ================= */}
      {isSettingsOpen && (
        <SettingsModal
          outlet={currentOutlet}
          onClose={() => setIsSettingsOpen(false)}
          onSaved={fetchData}
        />
      )}

      {/* ================= DUAL-FORMAT RECEIPT / A4 TAX INVOICE MODAL ================= */}
      {isReceiptModalOpen && lastInvoice && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-[#E6E6E0]">
            <div className="flex items-center justify-between pb-3 border-b border-[#ECECE7]">
              <div className="flex gap-2">
                <button
                  onClick={() => setReceiptFormat('thermal_80mm')}
                  className={`px-3 py-1 rounded-lg text-xs font-medium ${
                    receiptFormat === 'thermal_80mm' ? 'bg-[#111111] text-white' : 'bg-[#F7F7F5] text-[#555550]'
                  }`}
                >
                  80mm Thermal
                </button>
                <button
                  onClick={() => setReceiptFormat('a4_tax_invoice')}
                  className={`px-3 py-1 rounded-lg text-xs font-medium ${
                    receiptFormat === 'a4_tax_invoice' ? 'bg-[#111111] text-white' : 'bg-[#F7F7F5] text-[#555550]'
                  }`}
                >
                  A4 GST Tax Invoice
                </button>
              </div>
              <button onClick={() => setIsReceiptModalOpen(false)} className="text-[#8A8A84] hover:text-[#111111]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="my-4 p-5 bg-[#FAFAF8] border border-[#E6E6E0] rounded-xl font-mono text-xs">
              {receiptFormat === 'thermal_80mm' ? (
                <div className="text-center">
                  <h4 className="font-bold text-sm">{lastInvoice.outlet_name}</h4>
                  <p className="text-[10px] text-neutral-500">GSTIN: {lastInvoice.outlet_gstin || '29AAACZ1122D1Z0'}</p>
                  <p className="text-[10px] text-neutral-500">{lastInvoice.outlet_phone}</p>
                  <div className="border-b border-dashed border-neutral-400 my-2" />
                  <div className="flex justify-between text-[11px] text-left">
                    <span>Inv: {lastInvoice.invoiceNumber || lastInvoice.invoice_number}</span>
                    <span>{lastInvoice.date}</span>
                  </div>
                  <div className="text-[11px] text-left">Customer: {lastInvoice.customer_name}</div>
                  <div className="border-b border-dashed border-neutral-400 my-2" />
                  <table className="w-full text-left text-[11px]">
                    <thead>
                      <tr className="border-b border-neutral-300">
                        <th className="py-1">Item</th>
                        <th className="py-1 text-center">Qty</th>
                        <th className="py-1 text-right">Amt</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lastInvoice.items?.map((it: any, i: number) => (
                        <tr key={i}>
                          <td className="py-1">
                            <div>{it.name}</div>
                            {it.serial_number && <div className="text-[9px] text-neutral-500">SN: {it.serial_number}</div>}
                          </td>
                          <td className="py-1 text-center">{it.quantity}</td>
                          <td className="py-1 text-right">₹{(it.quantity * it.rate).toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="border-b border-dashed border-neutral-400 my-2" />
                  <div className="flex justify-between text-[11px]">
                    <span>Subtotal:</span>
                    <span>₹{(lastInvoice.subtotal || 0).toFixed(2)}</span>
                  </div>
                  {Number(lastInvoice.discount || 0) > 0 && (
                    <div className="flex justify-between text-[11px] text-emerald-700">
                      <span>Discount:</span>
                      <span>-₹{Number(lastInvoice.discount).toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[11px]">
                    <span>CGST + SGST:</span>
                    <span>₹{((lastInvoice.cgst || 0) + (lastInvoice.sgst || 0)).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-xs mt-1 pt-1 border-t border-neutral-300">
                    <span>TOTAL:</span>
                    <span>₹{(lastInvoice.totalAmount ?? lastInvoice.total_amount ?? 0).toFixed(2)}</span>
                  </div>
                  <div className="text-[10px] text-left mt-1 text-neutral-600">
                    Tender: {lastInvoice.tenderSummary}
                  </div>
                  <div className="border-b border-dashed border-neutral-400 my-3" />
                  <p className="text-[10px] text-neutral-500">{lastInvoice.receipt_footer || 'Thank you! Visit again.'}</p>
                </div>
              ) : (
                <div>
                  <div className="flex justify-between items-start border-b border-neutral-300 pb-3">
                    <div>
                      <h3 className="font-bold text-sm text-neutral-900">{lastInvoice.outlet_name}</h3>
                      <p className="text-[10px] text-neutral-600">{lastInvoice.outlet_address}</p>
                      <p className="text-[10px] text-neutral-600">GSTIN: {lastInvoice.outlet_gstin}</p>
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-xs">TAX INVOICE</span>
                      <p className="text-[10px] text-neutral-600">
                        {lastInvoice.invoiceNumber || lastInvoice.invoice_number}
                      </p>
                      <p className="text-[10px] text-neutral-600">{lastInvoice.date}</p>
                    </div>
                  </div>
                  <div className="my-3 text-[11px]">
                    <span className="font-semibold block text-[10px] uppercase text-neutral-500">Billed To:</span>
                    <div>{lastInvoice.customer_name}</div>
                    <div className="text-[10px] text-neutral-600">Ph: {lastInvoice.customer_phone}</div>
                    <div className="text-[10px] text-neutral-600">GSTIN: {lastInvoice.customer_gstin}</div>
                  </div>
                  <table className="w-full text-left text-[10px] my-3">
                    <thead className="bg-neutral-200">
                      <tr>
                        <th className="p-1.5">Item</th>
                        <th className="p-1.5 text-center">Qty</th>
                        <th className="p-1.5 text-right">Rate</th>
                        <th className="p-1.5 text-right">GST</th>
                        <th className="p-1.5 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200">
                      {lastInvoice.items?.map((it: any, i: number) => (
                        <tr key={i}>
                          <td className="p-1.5">
                            {it.name}
                            {it.serial_number && <div className="text-[9px] text-neutral-500">SN: {it.serial_number}</div>}
                          </td>
                          <td className="p-1.5 text-center">{it.quantity}</td>
                          <td className="p-1.5 text-right">₹{it.rate}</td>
                          <td className="p-1.5 text-right">{it.gst_rate}%</td>
                          <td className="p-1.5 text-right">
                            ₹{(it.quantity * it.rate * (1 + it.gst_rate / 100)).toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="flex justify-end pt-2 border-t border-neutral-300">
                    <div className="w-48 text-[11px] flex flex-col gap-1">
                      <div className="flex justify-between">
                        <span>Taxable Amt:</span>
                        <span>₹{(lastInvoice.subtotal || 0).toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>CGST + SGST:</span>
                        <span>₹{((lastInvoice.cgst || 0) + (lastInvoice.sgst || 0)).toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between font-bold border-t border-neutral-300 pt-1">
                        <span>Invoice Total:</span>
                        <span>₹{(lastInvoice.totalAmount ?? lastInvoice.total_amount ?? 0).toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={() => window.print()}
              className="w-full py-2.5 bg-[#111111] hover:bg-neutral-800 text-white rounded-xl font-medium text-xs flex items-center justify-center gap-1.5"
            >
              <Printer className="w-4 h-4" /> Print Document
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
