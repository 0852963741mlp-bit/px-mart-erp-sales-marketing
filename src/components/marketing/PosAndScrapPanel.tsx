'use client';

import React, { useEffect, useMemo, useState } from 'react';
import type {
  SalesOrderChannel,
  SalesPaymentPaymentMethod,
} from '@/types/erp';
import type {
  CartPricingSummary,
  EnrichedBatchStock,
  MarketingErpState,
} from '@/types/marketing-ui';
import type { ScrapPrefill } from '@/hooks/useMarketingErp';
import { calculateScrapCostLoss } from '@/services/marketing.service';
import { AlertIcon, CartIcon, CheckCircleIcon, TrashIcon } from './Icons';

interface PosAndScrapPanelProps {
  state: MarketingErpState;
  salesFloorStock: EnrichedBatchStock[];
  busy: boolean;
  channel: SalesOrderChannel;
  setChannel: (c: SalesOrderChannel) => void;
  memberId: string;
  setMemberId: (id: string) => void;
  paymentMethod: SalesPaymentPaymentMethod;
  setPaymentMethod: (m: SalesPaymentPaymentMethod) => void;
  cartPricing: CartPricingSummary;
  onAddToCart: (productId: string, batchId: string, maxStock: number) => void;
  onUpdateCartQty: (batchId: string, qty: number, maxStock: number) => void;
  onClearCart: () => void;
  onCheckout: () => Promise<void>;
  scrapPrefill: ScrapPrefill | null;
  onSubmitScrap: (input: {
    product_id: string;
    batch_id: string;
    scrap_qty: number;
    reason: string;
  }) => Promise<boolean>;
}

const PAYMENT_LABELS: Record<SalesPaymentPaymentMethod, string> = {
  PX_PAY: 'PX Pay',
  CASH: '現金',
  CREDIT_CARD: '信用卡',
  E_PAYMENT: '電子支付',
};

export function PosAndScrapPanel({
  state,
  salesFloorStock,
  busy,
  channel,
  setChannel,
  memberId,
  setMemberId,
  paymentMethod,
  setPaymentMethod,
  cartPricing,
  onAddToCart,
  onUpdateCartQty,
  onClearCart,
  onCheckout,
  scrapPrefill,
  onSubmitScrap,
}: PosAndScrapPanelProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<
    'ALL' | 'XSG' | 'PROMO' | 'EXPIRED'
  >('ALL');

  // Scrap Form State
  const scrapCandidates = useMemo(
    () => salesFloorStock.filter((s) => s.inventory.quantity > 0),
    [salesFloorStock],
  );
  const defaultScrapItem = useMemo(
    () =>
      scrapCandidates.find((s) => s.nearExpiryTier === 'EXPIRED') ??
      scrapCandidates[0] ??
      null,
    [scrapCandidates],
  );

  const [scrapBatchId, setScrapBatchId] = useState<string>(
    scrapPrefill?.batch_id ?? defaultScrapItem?.batch.id ?? '',
  );
  const [scrapQty, setScrapQty] = useState<number>(
    scrapPrefill?.max_qty ?? 1,
  );
  const [scrapReason, setScrapReason] = useState<string>(
    scrapPrefill?.reason ?? '過期報廢（逾效期未售出）',
  );

  useEffect(() => {
    if (scrapPrefill) {
      setScrapBatchId(scrapPrefill.batch_id);
      setScrapQty(scrapPrefill.max_qty);
      setScrapReason(scrapPrefill.reason);
    }
  }, [scrapPrefill]);

  const selectedScrapStock = useMemo(
    () =>
      scrapCandidates.find((s) => s.batch.id === scrapBatchId) ??
      defaultScrapItem,
    [scrapCandidates, scrapBatchId, defaultScrapItem],
  );

  const estimatedCostLoss = selectedScrapStock
    ? calculateScrapCostLoss(scrapQty, selectedScrapStock.batch)
    : 0;

  // Map product-targeted promotions (BOGO / 2nd 50% off) for display badges
  const productPromoTagMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of state.promotions) {
      if (!p.is_active) continue;
      const cond = p.target_condition ?? '';
      const prodMatch = cond.match(/PRODUCT:([^;]+)/);
      if (!prodMatch) continue;
      if (p.promo_type === 'BOGO') {
        map.set(prodMatch[1], '買一送一');
      } else if (cond.includes('SECOND_ITEM_50_OFF')) {
        map.set(prodMatch[1], '第二件五折');
      }
    }
    return map;
  }, [state.promotions]);

  const filteredStock = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return salesFloorStock.filter((item) => {
      if (item.inventory.quantity <= 0) return false;
      if (q) {
        const hit =
          item.product.name.toLowerCase().includes(q) ||
          item.product.barcode.includes(q) ||
          item.batch.id.toLowerCase().includes(q);
        if (!hit) return false;
      }
      if (filterMode === 'XSG') {
        return (
          item.appliedXsgPromoId !== null ||
          item.nearExpiryTier === 'XSG_60' ||
          item.nearExpiryTier === 'XSG_80'
        );
      }
      if (filterMode === 'PROMO') {
        return productPromoTagMap.has(item.product.id);
      }
      if (filterMode === 'EXPIRED') {
        return item.nearExpiryTier === 'EXPIRED';
      }
      return true;
    });
  }, [salesFloorStock, searchQuery, filterMode, productPromoTagMap]);

  const stockQtyByBatch = useMemo(
    () =>
      new Map(salesFloorStock.map((s) => [s.batch.id, s.inventory.quantity])),
    [salesFloorStock],
  );

  const handleScrapSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedScrapStock) return;
    const ok = await onSubmitScrap({
      product_id: selectedScrapStock.product.id,
      batch_id: selectedScrapStock.batch.id,
      scrap_qty: scrapQty,
      reason: scrapReason,
    });
    if (ok) {
      setScrapQty(1);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: POS / PX Go Product-Batch Catalog */}
        <section className="lg:col-span-7 bg-white rounded-xl border border-slate-200/90 shadow-xs p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                賣場商品與批號選擇（依 SALES_FLOOR 庫存即時檢核）
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {channel === 'PX_GO_DELIVERY'
                  ? '全聯小時達模式：列表已依 FEFO 效期由近至遠排序供門市揀貨。'
                  : '實體門市 POS 模式：掃碼或點選商品批號加入結帳，已過期批號強制攔截。'}
              </p>
            </div>
            {/* Channel Toggle */}
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
              <button
                type="button"
                onClick={() => setChannel('POS_STORE')}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  channel === 'POS_STORE'
                    ? 'bg-[#0052A3] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                門市 POS (POS_STORE)
              </button>
              <button
                type="button"
                onClick={() => setChannel('PX_GO_DELIVERY')}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  channel === 'PX_GO_DELIVERY'
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                全聯小時達 (PX_GO_DELIVERY)
              </button>
            </div>
          </div>

          {/* Search & Filter Controls */}
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜尋品名、條碼（如 4710018...）或批號..."
              className="flex-1 min-w-[200px] rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-[#0052A3] focus:outline-none focus:ring-2 focus:ring-[#0052A3]/15"
            />
            {(
              [
                { id: 'ALL', label: '全部上架品' },
                { id: 'XSG', label: '惜食光即期' },
                { id: 'PROMO', label: '買一送一 / 2件5折' },
                { id: 'EXPIRED', label: '已過期攔截' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterMode(f.id)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                  filterMode === f.id
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Catalog Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[600px] overflow-y-auto pr-1">
            {filteredStock.map((item) => {
              const isExpired = item.nearExpiryTier === 'EXPIRED';
              const promoTag = productPromoTagMap.get(item.product.id);
              const inCartQty =
                cartPricing.items.find((c) => c.batch.id === item.batch.id)
                  ?.quantity ?? 0;

              return (
                <div
                  key={item.inventory.id}
                  className={`rounded-xl border p-3.5 flex flex-col justify-between transition-all ${
                    isExpired
                      ? 'border-red-200 bg-red-50/40'
                      : inCartQty > 0
                        ? 'border-[#0052A3] bg-blue-50/25 ring-1 ring-[#0052A3]/20'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-sm font-bold text-slate-900 leading-snug">
                        {item.product.name}
                      </div>
                      <div className="text-right tabular-nums shrink-0">
                        {item.appliedXsgPromoId && !isExpired ? (
                          <>
                            <div className="text-[11px] line-through text-slate-400">
                              ${item.product.selling_price}
                            </div>
                            <div className="text-sm font-bold text-orange-600">
                              ${item.effectiveUnitPrice}
                            </div>
                          </>
                        ) : (
                          <div className="text-sm font-bold text-slate-900">
                            ${item.product.selling_price}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="text-[11px] font-mono text-slate-500 mt-1">
                      {item.batch.id} · 效期 {item.batch.expiry_date}
                    </div>

                    <div className="flex flex-wrap gap-1.5 mt-2">
                      <span className="inline-flex rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-700 tabular-nums">
                        賣場庫存 {item.inventory.quantity} {item.product.unit}
                      </span>
                      {item.appliedXsgPromoId === 'PROMO-XSG-60' &&
                        !isExpired && (
                          <span className="inline-flex rounded bg-orange-100 border border-orange-200 px-1.5 py-0.5 text-[10px] font-semibold text-orange-800">
                            惜食光 6 折
                          </span>
                        )}
                      {item.appliedXsgPromoId === 'PROMO-XSG-80' &&
                        !isExpired && (
                          <span className="inline-flex rounded bg-amber-100 border border-amber-200 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                            惜食光 8 折
                          </span>
                        )}
                      {promoTag && !isExpired && (
                        <span className="inline-flex rounded bg-emerald-100 border border-emerald-200 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                          {promoTag}
                        </span>
                      )}
                      {isExpired && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                          <AlertIcon className="w-3 h-3" />
                          已過期禁止結帳
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-100">
                    {isExpired ? (
                      <button
                        type="button"
                        onClick={() => {
                          setScrapBatchId(item.batch.id);
                          setScrapQty(item.inventory.quantity);
                          setScrapReason('過期報廢（POS 結帳攔截逾效期品）');
                        }}
                        className="w-full rounded-lg bg-red-600/10 border border-red-300 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-600 hover:text-white transition-colors cursor-pointer"
                      >
                        帶入右側報廢單（進價 ${item.batch.unit_cost}）
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={inCartQty >= item.inventory.quantity}
                        onClick={() =>
                          onAddToCart(
                            item.product.id,
                            item.batch.id,
                            item.inventory.quantity,
                          )
                        }
                        className="w-full rounded-lg bg-[#0052A3] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#004082] disabled:opacity-40 transition-colors cursor-pointer"
                      >
                        {inCartQty > 0
                          ? `再加 1 件（購物車已有 ${inCartQty}）`
                          : '+ 加入結帳車'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right: POS Checkout Cart + Scrap Record Form */}
        <div className="lg:col-span-5 space-y-6">
          {/* POS Checkout Cart */}
          <section className="bg-white rounded-xl border border-slate-200/90 shadow-xs p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <CartIcon className="w-4 h-4 text-[#0052A3]" />
                {channel === 'PX_GO_DELIVERY'
                  ? '全聯小時達結帳單'
                  : '門市 POS 收銀結帳車'}
              </h3>
              {cartPricing.items.length > 0 && (
                <button
                  type="button"
                  onClick={onClearCart}
                  className="text-xs text-slate-500 hover:text-red-600 cursor-pointer"
                >
                  清空
                </button>
              )}
            </div>

            {/* Member & Payment Controls */}
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  福利卡／PX Pay 會員 (member_id)
                </label>
                <input
                  type="text"
                  value={memberId}
                  onChange={(e) => setMemberId(e.target.value)}
                  placeholder="留空代表非會員"
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-mono text-slate-900"
                />
                <div className="flex gap-1 mt-1">
                  {['MEM-880123', 'MEM-880456', ''].map((id) => (
                    <button
                      key={id || 'guest'}
                      type="button"
                      onClick={() => setMemberId(id)}
                      className="rounded bg-slate-100 hover:bg-slate-200 px-1.5 py-0.5 text-[10px] text-slate-700 cursor-pointer"
                    >
                      {id || '非會員'}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  支付方式（拋轉 sales_payments）
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) =>
                    setPaymentMethod(
                      e.target.value as SalesPaymentPaymentMethod,
                    )
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                >
                  {(
                    ['PX_PAY', 'CASH', 'CREDIT_CARD', 'E_PAYMENT'] as const
                  ).map((m) => (
                    <option key={m} value={m}>
                      {PAYMENT_LABELS[m]} ({m})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Cart Items */}
            {cartPricing.items.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 py-6 text-center text-xs text-slate-500">
                請由左側選擇未過期商品批號加入購物車（試試選 2 件樂事洋芋片觸發「買一送一」，或選 2 瓶義美豆奶觸發「第二件五折」！）
              </div>
            ) : (
              <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                {cartPricing.items.map((line) => {
                  const maxStock = stockQtyByBatch.get(line.batch.id) ?? 99;
                  return (
                    <div
                      key={line.batch.id}
                      className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 truncate">
                            {line.product.name}
                          </div>
                          <div className="text-[10px] font-mono text-slate-500">
                            {line.batch.id} · 原價 ${line.product.selling_price}
                          </div>
                          {line.applied_promo_name && (
                            <div className="text-[11px] font-medium text-emerald-700 mt-0.5">
                              ✓ 自動套用：{line.applied_promo_name}（省 $
                              {line.discount_amount}）
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateCartQty(
                                line.batch.id,
                                line.quantity - 1,
                                maxStock,
                              )
                            }
                            className="h-6 w-6 rounded border border-slate-300 bg-white text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                          >
                            -
                          </button>
                          <span className="w-6 text-center text-xs font-bold tabular-nums">
                            {line.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateCartQty(
                                line.batch.id,
                                line.quantity + 1,
                                maxStock,
                              )
                            }
                            className="h-6 w-6 rounded border border-slate-300 bg-white text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </div>
                      <div className="mt-1.5 flex items-center justify-between text-[11px] tabular-nums text-slate-600">
                        <span>成交均價 NT${line.unit_price}</span>
                        <span className="font-bold text-slate-900">
                          小計 NT${line.line_final_amount}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Totals Breakdown */}
            <div className="mt-4 pt-3 border-t border-slate-200 space-y-1.5 text-xs tabular-nums">
              <div className="flex justify-between text-slate-600">
                <span>原價小計 (subtotal_amount)</span>
                <span>NT${cartPricing.subtotal_amount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-emerald-700 font-medium">
                <span>促銷折讓 (discount_amount)</span>
                <span>-NT${cartPricing.discount_amount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-slate-900 pt-1 border-t border-slate-100">
                <span>實收總金額 (final_amount)</span>
                <span className="text-[#0052A3]">
                  NT${cartPricing.final_amount.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-[11px] text-amber-700 bg-amber-50/80 rounded-md px-2.5 py-1.5 mt-1">
                <span>
                  贈送福利點數 (earned_points)
                  {cartPricing.points_multiplier > 1
                    ? `（已觸發 ${cartPricing.points_multiplier} 倍送！）`
                    : memberId.trim()
                      ? '（每滿 $100 贈 3 點）'
                      : '（未報會員不累計）'}
                </span>
                <span className="font-bold">+{cartPricing.earned_points} 點</span>
              </div>
            </div>

            <button
              type="button"
              disabled={
                busy ||
                cartPricing.items.length === 0 ||
                cartPricing.hasExpiredItem
              }
              onClick={onCheckout}
              className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#0052A3] px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-[#004082] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <CheckCircleIcon className="w-4 h-4" />
              {busy ? '結帳與扣庫存中...' : '完成結帳（即時扣減該批號庫存）'}
            </button>
          </section>

          {/* Scrap Record Form */}
          <section className="bg-white rounded-xl border border-red-200/80 shadow-xs p-5">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <TrashIcon className="w-4 h-4 text-red-600" />
              商品報廢單（寫入 scrap_records）
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 mb-3.5">
              過期未售出或破損商品執行報廢，即時扣減門市該批號庫存並依<strong>批次進價 (unit_cost)</strong> 認列報廢成本損失。
            </p>

            <form onSubmit={handleScrapSubmit} className="space-y-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  選擇報廢商品與批號
                </label>
                <select
                  value={selectedScrapStock?.batch.id ?? ''}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setScrapBatchId(nextId);
                    const found = scrapCandidates.find(
                      (s) => s.batch.id === nextId,
                    );
                    if (found) {
                      setScrapQty(Math.min(scrapQty, found.inventory.quantity));
                    }
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
                >
                  {scrapCandidates.map((s) => (
                    <option key={s.inventory.id} value={s.batch.id}>
                      {s.nearExpiryTier === 'EXPIRED' ? '[已過期] ' : ''}
                      {s.product.name} ({s.batch.id} / 庫存{' '}
                      {s.inventory.quantity} / 進價 ${s.batch.unit_cost})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">
                    報廢數量
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={selectedScrapStock?.inventory.quantity ?? 1}
                    value={scrapQty}
                    onChange={(e) =>
                      setScrapQty(Math.max(1, Number(e.target.value) || 1))
                    }
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs tabular-nums"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">
                    報廢原因 (reason)
                  </label>
                  <input
                    type="text"
                    required
                    value={scrapReason}
                    onChange={(e) => setScrapReason(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>

              {selectedScrapStock && (
                <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-800 flex items-center justify-between tabular-nums">
                  <span>
                    成本損失公式：{scrapQty} × 進價 $
                    {selectedScrapStock.batch.unit_cost}（非售價 $
                    {selectedScrapStock.product.selling_price}）
                  </span>
                  <strong className="text-sm">
                    NT${estimatedCostLoss.toFixed(2)}
                  </strong>
                </div>
              )}

              <button
                type="submit"
                disabled={busy || !selectedScrapStock}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-45 transition-colors cursor-pointer"
              >
                <TrashIcon className="w-3.5 h-3.5" />
                執行報廢單（扣庫存並拋轉財務報廢損耗）
              </button>
            </form>
          </section>
        </div>
      </div>

      {/* Bottom Tables: Sales Orders & Scrap Records */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white rounded-xl border border-slate-200/90 shadow-xs p-5">
          <h3 className="text-sm font-bold text-slate-900 mb-3">
            當日銷售訂單紀錄（sales_orders）
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="pb-2 font-medium">訂單編號</th>
                  <th className="pb-2 font-medium">通路</th>
                  <th className="pb-2 font-medium">會員</th>
                  <th className="pb-2 font-medium text-right">原價</th>
                  <th className="pb-2 font-medium text-right">折讓</th>
                  <th className="pb-2 font-medium text-right">實收</th>
                  <th className="pb-2 font-medium text-right">贈點</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {state.sales_orders.slice(0, 8).map((o) => (
                  <tr key={o.id} className="hover:bg-slate-50">
                    <td className="py-2 font-mono text-slate-800">{o.id}</td>
                    <td className="py-2">
                      <span
                        className={`inline-flex rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                          o.channel === 'PX_GO_DELIVERY'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-blue-50 text-[#0052A3] border border-blue-200'
                        }`}
                      >
                        {o.channel === 'PX_GO_DELIVERY' ? '小時達' : '門市 POS'}
                      </span>
                    </td>
                    <td className="py-2 font-mono text-slate-500">
                      {o.member_id ?? '非會員'}
                    </td>
                    <td className="py-2 text-right">${o.subtotal_amount}</td>
                    <td className="py-2 text-right text-emerald-700">
                      -${o.discount_amount}
                    </td>
                    <td className="py-2 text-right font-bold text-slate-900">
                      ${o.final_amount}
                    </td>
                    <td className="py-2 text-right text-amber-700">
                      +{o.earned_points}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="lg:col-span-5 bg-white rounded-xl border border-slate-200/90 shadow-xs p-5">
          <h3 className="text-sm font-bold text-slate-900 mb-3">
            當日商品報廢單紀錄（scrap_records）
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="pb-2 font-medium">報廢單號</th>
                  <th className="pb-2 font-medium">批號／原因</th>
                  <th className="pb-2 font-medium text-right">數量</th>
                  <th className="pb-2 font-medium text-right">成本損失</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {state.scrap_records.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="py-2 font-mono text-slate-800">{r.id}</td>
                    <td className="py-2">
                      <div className="font-mono text-[11px] text-slate-700">
                        {r.batch_id}
                      </div>
                      <div className="text-[11px] text-slate-500">{r.reason}</div>
                    </td>
                    <td className="py-2 text-right font-medium">{r.scrap_qty}</td>
                    <td className="py-2 text-right font-bold text-red-600">
                      ${r.cost_loss}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
