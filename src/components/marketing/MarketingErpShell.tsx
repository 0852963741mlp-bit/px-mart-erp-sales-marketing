'use client';

import React from 'react';
import {
  STORE_CLOCK_PRESETS,
  useMarketingErp,
  type MarketingTab,
} from '@/hooks/useMarketingErp';
import {
  CartIcon,
  CheckCircleIcon,
  ClockIcon,
  LedgerIcon,
  RefreshIcon,
  TagIcon,
  TruckIcon,
} from './Icons';
import { ReplenishmentPanel } from './ReplenishmentPanel';
import { PromotionEnginePanel } from './PromotionEnginePanel';
import { PosAndScrapPanel } from './PosAndScrapPanel';
import { FinanceSyncPanel } from './FinanceSyncPanel';

const TABS: Array<{
  id: MarketingTab;
  step: string;
  label: string;
  badge?: string;
  icon: (props: { className?: string }) => React.JSX.Element;
}> = [
  {
    id: 'replenishment',
    step: '01',
    label: '門市調撥與上架（FEFO）',
    icon: TruckIcon,
  },
  {
    id: 'promotions',
    step: '02',
    label: '惜食光與促銷引擎',
    badge: '亮點',
    icon: TagIcon,
  },
  {
    id: 'pos',
    step: '03',
    label: 'POS / 小時達結帳與報廢',
    icon: CartIcon,
  },
  {
    id: 'finance',
    step: '04',
    label: '財務會計分錄連動',
    icon: LedgerIcon,
  },
];

export function MarketingErpShell() {
  const erp = useMarketingErp();

  if (erp.loading || !erp.state || !erp.dailyFinanceSummary) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F6F8FB]">
        <div className="text-center space-y-2">
          <div className="h-8 w-8 mx-auto rounded-full border-2 border-[#0052A3] border-t-transparent animate-spin" />
          <p className="text-sm font-medium text-slate-600">
            載入全聯 ERP 銷售與行銷模組資料中...
          </p>
        </div>
      </div>
    );
  }

  const nearExpiryCount = erp.salesFloorStock.filter(
    (s) =>
      s.inventory.quantity > 0 &&
      (s.nearExpiryTier === 'XSG_60' || s.nearExpiryTier === 'XSG_80'),
  ).length;

  return (
    <div className="min-h-screen bg-[#F6F8FB] text-slate-900 flex flex-col">
      {/* Top PX Mart Enterprise Header */}
      <header className="bg-[#0052A3] text-white shadow-sm sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-white text-[#0052A3] font-black text-base flex items-center justify-center tracking-tight shadow-xs">
              PX
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold leading-tight tracking-tight">
                全聯福利中心 ERP — 銷售與行銷管理模組
              </h1>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-blue-100 mt-0.5">
                <span className="font-mono bg-white/15 px-1.5 py-0.5 rounded">
                  {erp.state.store_id} 台北大安店
                </span>
                <span>·</span>
                <span>營業日 {erp.state.business_date}</span>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <CheckCircleIcon className="w-3 h-3 text-emerald-300" />
                  官方 29 表 / 250 欄 Schema 合規
                </span>
              </div>
            </div>
          </div>

          {/* Store Clock Simulator & Reset */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 border border-white/20 px-2.5 py-1.5 text-xs">
              <ClockIcon className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="text-blue-100 hidden sm:inline">門市時鐘：</span>
              <select
                aria-label="門市模擬時鐘"
                value={erp.referenceTime}
                onChange={(e) => erp.setReferenceTime(e.target.value)}
                className="bg-transparent text-white font-semibold focus:outline-none cursor-pointer"
              >
                {STORE_CLOCK_PRESETS.map((p) => (
                  <option
                    key={p.iso}
                    value={p.iso}
                    className="text-slate-900 bg-white"
                  >
                    {p.label} — {p.sublabel}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              disabled={erp.busy}
              onClick={erp.handleResetDemo}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 hover:bg-white/25 border border-white/20 px-3 py-1.5 text-xs font-medium text-white transition-colors cursor-pointer"
            >
              <RefreshIcon className="w-3.5 h-3.5" />
              重置示範
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-white border-b border-slate-200 text-slate-700">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 flex overflow-x-auto gap-1">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = erp.activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => erp.setActiveTab(tab.id)}
                  className={`relative flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                    isActive
                      ? 'border-[#0052A3] text-[#0052A3]'
                      : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  <span className="font-mono text-[11px] opacity-60">
                    {tab.step}
                  </span>
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                  {tab.badge && (
                    <span className="rounded-full bg-amber-100 text-amber-800 px-1.5 py-0.5 text-[10px] font-bold">
                      {tab.badge}
                    </span>
                  )}
                  {tab.id === 'promotions' && nearExpiryCount > 0 && (
                    <span className="rounded-full bg-orange-600 text-white px-1.5 py-0.5 text-[10px] font-bold tabular-nums">
                      {nearExpiryCount}
                    </span>
                  )}
                  {tab.id === 'pos' && erp.cartItems.length > 0 && (
                    <span className="rounded-full bg-[#0052A3] text-white px-1.5 py-0.5 text-[10px] font-bold tabular-nums">
                      {erp.cartItems.reduce((s, c) => s + c.quantity, 0)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Toast Notification */}
      {erp.toast && (
        <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 pt-4">
          <div
            role="status"
            className={`rounded-xl border px-4 py-3 text-xs sm:text-sm font-medium flex items-center justify-between gap-3 shadow-xs ${
              erp.toast.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-red-50 border-red-200 text-red-900'
            }`}
          >
            <span>{erp.toast.text}</span>
            <button
              type="button"
              onClick={() => erp.setToast(null)}
              className="text-xs opacity-70 hover:opacity-100 cursor-pointer shrink-0"
            >
              關閉
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex-1">
        {erp.activeTab === 'replenishment' && (
          <ReplenishmentPanel
            state={erp.state}
            warehouseStock={erp.warehouseStock}
            salesFloorStock={erp.salesFloorStock}
            referenceTime={erp.referenceTime}
            busy={erp.busy}
            onReplenish={erp.handleFefoReplenish}
          />
        )}

        {erp.activeTab === 'promotions' && (
          <PromotionEnginePanel
            state={erp.state}
            salesFloorStock={erp.salesFloorStock}
            busy={erp.busy}
            onApplyXsgTag={erp.handleApplyXsgTag}
            onCreatePromotion={erp.handleCreatePromotion}
            onTogglePromotion={erp.handleTogglePromotion}
            onJumpToScrap={erp.jumpToScrap}
          />
        )}

        {erp.activeTab === 'pos' && (
          <PosAndScrapPanel
            state={erp.state}
            salesFloorStock={erp.salesFloorStock}
            busy={erp.busy}
            channel={erp.channel}
            setChannel={erp.setChannel}
            memberId={erp.memberId}
            setMemberId={erp.setMemberId}
            paymentMethod={erp.paymentMethod}
            setPaymentMethod={erp.setPaymentMethod}
            cartPricing={erp.cartPricing}
            onAddToCart={erp.addToCart}
            onUpdateCartQty={erp.updateCartQty}
            onClearCart={erp.clearCart}
            onCheckout={erp.handleCheckout}
            scrapPrefill={erp.scrapPrefill}
            onSubmitScrap={erp.handleSubmitScrap}
          />
        )}

        {erp.activeTab === 'finance' && (
          <FinanceSyncPanel
            state={erp.state}
            summary={erp.dailyFinanceSummary}
            busy={erp.busy}
            onSyncDailyFinance={erp.handleSyncDailyFinance}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
          <div>
            全聯（PX Mart）ERP 管理資訊系統專題 · 模組 2：銷售與行銷管理（寫入資料表：<code className="font-mono text-slate-700">promotions</code>, <code className="font-mono text-slate-700">sales_orders</code>, <code className="font-mono text-slate-700">sales_order_items</code>, <code className="font-mono text-slate-700">scrap_records</code>）
          </div>
          <div className="font-mono">
            Schema v2.0.0 · MySQL 8.0+ · Next.js + TypeScript + Tailwind CSS
          </div>
        </div>
      </footer>
    </div>
  );
}
