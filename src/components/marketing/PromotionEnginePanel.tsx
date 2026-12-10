'use client';

import React, { useMemo, useState } from 'react';
import type { PromotionPromoType } from '@/types/erp';
import type {
  EnrichedBatchStock,
  MarketingErpState,
} from '@/types/marketing-ui';
import type { ScrapPrefill } from '@/hooks/useMarketingErp';
import { roundMoney } from '@/services/marketing.service';
import { AlertIcon, CheckCircleIcon, TagIcon, TrashIcon } from './Icons';

interface PromotionEnginePanelProps {
  state: MarketingErpState;
  salesFloorStock: EnrichedBatchStock[];
  busy: boolean;
  onApplyXsgTag: (batchIds: string[], discountRate: 0.6 | 0.8) => Promise<void>;
  onCreatePromotion: (input: {
    name: string;
    promo_type: PromotionPromoType;
    discount_value: number;
    target_condition: string;
    start_date: string;
    end_date: string;
  }) => Promise<boolean>;
  onTogglePromotion: (id: string, isActive: boolean) => Promise<void>;
  onJumpToScrap: (prefill: ScrapPrefill) => void;
}

const PROMO_TYPE_BADGE: Record<
  PromotionPromoType,
  { label: string; cls: string }
> = {
  DISCOUNT_RATE: {
    label: '折扣促銷 DISCOUNT_RATE',
    cls: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  BOGO: {
    label: '買一送一 BOGO',
    cls: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  POINTS_MULTIPLIER: {
    label: '福利點數倍數 POINTS_MULTIPLIER',
    cls: 'bg-blue-50 text-[#0052A3] border-blue-200',
  },
};

export function PromotionEnginePanel({
  state,
  salesFloorStock,
  busy,
  onApplyXsgTag,
  onCreatePromotion,
  onTogglePromotion,
  onJumpToScrap,
}: PromotionEnginePanelProps) {
  // Filter SALES_FLOOR batches with stock > 0 that are <= 24h or expired
  const monitoredBatches = useMemo(
    () =>
      salesFloorStock.filter(
        (item) =>
          item.inventory.quantity > 0 &&
          (item.nearExpiryTier === 'XSG_60' ||
            item.nearExpiryTier === 'XSG_80' ||
            item.nearExpiryTier === 'EXPIRED'),
      ),
    [salesFloorStock],
  );

  const xsg60Candidates = monitoredBatches.filter(
    (b) => b.nearExpiryTier === 'XSG_60',
  );
  const xsg80Candidates = monitoredBatches.filter(
    (b) => b.nearExpiryTier === 'XSG_80',
  );
  const expiredBatches = monitoredBatches.filter(
    (b) => b.nearExpiryTier === 'EXPIRED',
  );

  // Member Promotion Creator State
  const [template, setTemplate] = useState<'POINTS' | 'BOGO' | 'SECOND_50'>(
    'POINTS',
  );
  const [promoName, setPromoName] = useState<string>(
    '週末滿額加碼：單筆滿 NT$300 福利點數 5 倍送',
  );
  const [promoType, setPromoType] =
    useState<PromotionPromoType>('POINTS_MULTIPLIER');
  const [discountValue, setDiscountValue] = useState<number>(5);
  const [targetProductId, setTargetProductId] = useState<string>('PROD-FZ-005');
  const [minSpend, setMinSpend] = useState<number>(300);

  const applyTemplate = (next: 'POINTS' | 'BOGO' | 'SECOND_50') => {
    setTemplate(next);
    if (next === 'POINTS') {
      setPromoType('POINTS_MULTIPLIER');
      setDiscountValue(5);
      setMinSpend(300);
      setPromoName('週末滿額加碼：單筆滿 NT$300 福利點數 5 倍送');
    } else if (next === 'BOGO') {
      setPromoType('BOGO');
      setDiscountValue(0.5);
      const prod =
        state.products.find((p) => p.id === targetProductId) ??
        state.products[0];
      setPromoName(`會員專享：${prod.name} 買一送一`);
    } else {
      setPromoType('DISCOUNT_RATE');
      setDiscountValue(0.5);
      const prod =
        state.products.find((p) => p.id === targetProductId) ??
        state.products[0];
      setPromoName(`限時促銷：${prod.name} 第二件五折`);
    }
  };

  const handleBatchAutoTagAll = async () => {
    if (xsg60Candidates.length > 0) {
      await onApplyXsgTag(
        xsg60Candidates.map((b) => b.batch.id),
        0.6,
      );
    }
    if (xsg80Candidates.length > 0) {
      await onApplyXsgTag(
        xsg80Candidates.map((b) => b.batch.id),
        0.8,
      );
    }
  };

  const handleSubmitNewPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoName.trim()) return;
    let targetCondition = '';
    if (template === 'POINTS') {
      targetCondition = `MIN_SPEND:${minSpend};MEMBER_ONLY:true`;
    } else if (template === 'BOGO') {
      targetCondition = `PRODUCT:${targetProductId};RULE:BOGO`;
    } else {
      targetCondition = `PRODUCT:${targetProductId};RULE:SECOND_ITEM_50_OFF`;
    }

    const ok = await onCreatePromotion({
      name: promoName,
      promo_type: promoType,
      discount_value: discountValue,
      target_condition: targetCondition,
      start_date: '2026-12-09 00:00:00',
      end_date: '2026-12-31 23:59:59',
    });
    if (ok) {
      setPromoName('');
    }
  };

  return (
    <div className="space-y-6">
      {/* Section 1: 全聯「惜食光」自動化偵測與一鍵貼標 */}
      <section className="bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 bg-gradient-to-r from-amber-50/90 via-white to-white flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center rounded-md bg-amber-600 px-2 py-0.5 text-[11px] font-bold text-white tracking-wide">
                核心亮點
              </span>
              <h2 className="text-base font-bold text-slate-900">
                全聯「惜食光」即期品自動偵測與一鍵貼標引擎
              </h2>
            </div>
            <p className="text-xs text-slate-600 mt-1">
              系統即時掃描賣場（<code className="font-mono">SALES_FLOOR</code>）效期 ≤ 24 小時之生鮮／冷藏／烘焙批號：≤ 8 小時建議 <strong>6 折</strong>、8~24 小時建議 <strong>8 折</strong>；已過期商品自動鎖定禁止販售並引導報廢。
            </p>
          </div>
          <button
            type="button"
            disabled={
              busy ||
              (xsg60Candidates.length === 0 && xsg80Candidates.length === 0)
            }
            onClick={handleBatchAutoTagAll}
            className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-amber-700 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <TagIcon className="w-4 h-4" />
            一鍵全部套用惜食光標籤（{xsg60Candidates.length + xsg80Candidates.length} 批）
          </button>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 border-b border-slate-200 bg-slate-50/50">
          <div className="px-5 py-3 flex items-center justify-between">
            <div>
              <div className="text-xs font-medium text-slate-500">
                ≤ 8 小時到期（建議 6 折）
              </div>
              <div className="text-xl font-bold text-orange-600 tabular-nums mt-0.5">
                {xsg60Candidates.length} 批號
              </div>
            </div>
            <span className="rounded-lg bg-orange-100 text-orange-700 px-2.5 py-1 text-xs font-bold">
              6 折 (0.6)
            </span>
          </div>
          <div className="px-5 py-3 flex items-center justify-between">
            <div>
              <div className="text-xs font-medium text-slate-500">
                8 ~ 24 小時到期（建議 8 折）
              </div>
              <div className="text-xl font-bold text-amber-600 tabular-nums mt-0.5">
                {xsg80Candidates.length} 批號
              </div>
            </div>
            <span className="rounded-lg bg-amber-100 text-amber-800 px-2.5 py-1 text-xs font-bold">
              8 折 (0.8)
            </span>
          </div>
          <div className="px-5 py-3 flex items-center justify-between">
            <div>
              <div className="text-xs font-medium text-slate-500">
                已逾效期（POS 強制鎖定）
              </div>
              <div className="text-xl font-bold text-red-600 tabular-nums mt-0.5">
                {expiredBatches.length} 批號
              </div>
            </div>
            <span className="rounded-lg bg-red-100 text-red-700 px-2.5 py-1 text-xs font-bold">
              須轉報廢單
            </span>
          </div>
        </div>

        {/* Monitored Batches List */}
        <div className="p-5">
          {monitoredBatches.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
              目前時段賣場內無 24 小時內到期或過期商品（可於頁首切換「門市模擬時鐘」測試不同時段）。
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {monitoredBatches.map((item) => {
                const isExpired = item.nearExpiryTier === 'EXPIRED';
                const isTagged60 = item.appliedXsgPromoId === 'PROMO-XSG-60';
                const isTagged80 = item.appliedXsgPromoId === 'PROMO-XSG-80';
                const price60 = roundMoney(item.product.selling_price * 0.6);
                const price80 = roundMoney(item.product.selling_price * 0.8);

                return (
                  <div
                    key={item.inventory.id}
                    className={`rounded-xl border p-4 flex flex-col justify-between transition-shadow hover:shadow-sm ${
                      isExpired
                        ? 'border-red-200 bg-red-50/40'
                        : isTagged60 || isTagged80
                          ? 'border-amber-300 bg-amber-50/25'
                          : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-bold text-slate-900">
                            {item.product.name}
                          </div>
                          <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                            {item.batch.id} · 效期 {item.batch.expiry_date}
                          </div>
                        </div>
                        {isExpired ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2.5 py-0.5 text-[11px] font-semibold text-white shrink-0">
                            <AlertIcon className="w-3 h-3" />
                            已過期
                          </span>
                        ) : (
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold shrink-0 tabular-nums ${
                              item.nearExpiryTier === 'XSG_60'
                                ? 'bg-orange-100 text-orange-800 border border-orange-200'
                                : 'bg-amber-100 text-amber-800 border border-amber-200'
                            }`}
                          >
                            剩 {item.remainingHours} 小時
                          </span>
                        )}
                      </div>

                      {/* Electronic Shelf Label Preview */}
                      <div className="mt-3 rounded-lg bg-slate-900 text-white px-3.5 py-2.5 flex items-center justify-between">
                        <div>
                          <div className="text-[10px] uppercase tracking-wider text-slate-400">
                            電子價籤 ESL 狀態
                          </div>
                          <div className="text-xs font-medium mt-0.5">
                            {isExpired ? (
                              <span className="text-red-400 font-semibold">
                                禁止結帳・請立即下架報廢
                              </span>
                            ) : isTagged60 ? (
                              <span className="text-orange-300 font-semibold">
                                ★ 惜食光 6 折已貼標
                              </span>
                            ) : isTagged80 ? (
                              <span className="text-amber-300 font-semibold">
                                ★ 惜食光 8 折已貼標
                              </span>
                            ) : (
                              <span className="text-slate-300">
                                尚未貼標（原價販售中）
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="text-right tabular-nums">
                          {item.appliedXsgPromoId && !isExpired ? (
                            <>
                              <div className="text-[11px] line-through text-slate-400">
                                NT${item.product.selling_price}
                              </div>
                              <div className="text-lg font-bold text-amber-300 leading-tight">
                                NT${item.effectiveUnitPrice}
                              </div>
                            </>
                          ) : (
                            <div className="text-lg font-bold text-white leading-tight">
                              NT${item.product.selling_price}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between text-xs text-slate-600 tabular-nums">
                        <span>
                          賣場現有庫存：
                          <strong className="text-slate-900">
                            {item.inventory.quantity} {item.product.unit}
                          </strong>
                        </span>
                        <span>批次進價 NT${item.batch.unit_cost}</span>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="mt-4 pt-3 border-t border-slate-200/80">
                      {isExpired ? (
                        <button
                          type="button"
                          onClick={() =>
                            onJumpToScrap({
                              product_id: item.product.id,
                              batch_id: item.batch.id,
                              max_qty: item.inventory.quantity,
                              reason: '過期報廢（逾效期未售出）',
                            })
                          }
                          className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700 transition-colors cursor-pointer"
                        >
                          <TrashIcon className="w-3.5 h-3.5" />
                          一鍵轉開「商品報廢單」（扣庫存＋認列損耗）
                        </button>
                      ) : (
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              onApplyXsgTag([item.batch.id], 0.6)
                            }
                            className={`rounded-lg px-2.5 py-2 text-xs font-semibold border transition-colors cursor-pointer ${
                              isTagged60
                                ? 'bg-orange-600 text-white border-orange-600'
                                : 'bg-white text-orange-700 border-orange-300 hover:bg-orange-50'
                            }`}
                          >
                            {isTagged60 ? '✓ 已貼 6 折' : `套用 6 折 ($${price60})`}
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              onApplyXsgTag([item.batch.id], 0.8)
                            }
                            className={`rounded-lg px-2.5 py-2 text-xs font-semibold border transition-colors cursor-pointer ${
                              isTagged80
                                ? 'bg-amber-600 text-white border-amber-600'
                                : 'bg-white text-amber-800 border-amber-300 hover:bg-amber-50'
                            }`}
                          >
                            {isTagged80 ? '✓ 已貼 8 折' : `套用 8 折 ($${price80})`}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Section 2: 會員促銷活動管理 (滿額贈點 / 買一送一 / 第二件五折) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-5 bg-white rounded-xl border border-slate-200/90 shadow-xs p-5">
          <h3 className="text-base font-semibold text-slate-900 mb-1">
            新增會員促銷活動（寫入 promotions）
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            快速設定全聯常見滿額贈福利點數、指定商品買一送一或第二件五折，立即生效於 POS 與全聯小時達結帳引擎。
          </p>

          <div className="grid grid-cols-3 gap-2 mb-4">
            {(
              [
                { id: 'POINTS', label: '滿額贈點' },
                { id: 'BOGO', label: '買一送一' },
                { id: 'SECOND_50', label: '第二件五折' },
              ] as const
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => applyTemplate(btn.id)}
                className={`rounded-lg px-2.5 py-2 text-xs font-semibold border transition-colors cursor-pointer ${
                  template === btn.id
                    ? 'bg-[#0052A3] text-white border-[#0052A3]'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmitNewPromo} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                活動名稱（name）
              </label>
              <input
                type="text"
                required
                value={promoName}
                onChange={(e) => setPromoName(e.target.value)}
                placeholder="例如：週末全館滿 300 福利點數 5 倍送"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0052A3] focus:outline-none focus:ring-2 focus:ring-[#0052A3]/15"
              />
            </div>

            {template === 'POINTS' ? (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    滿額門檻（NT$）
                  </label>
                  <input
                    type="number"
                    min={100}
                    step={50}
                    value={minSpend}
                    onChange={(e) => setMinSpend(Number(e.target.value) || 100)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    點數倍率（discount_value）
                  </label>
                  <input
                    type="number"
                    min={2}
                    max={10}
                    step={0.5}
                    value={discountValue}
                    onChange={(e) =>
                      setDiscountValue(Number(e.target.value) || 2)
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
                  />
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  指定活動商品（target_condition）
                </label>
                <select
                  value={targetProductId}
                  onChange={(e) => {
                    const pid = e.target.value;
                    setTargetProductId(pid);
                    const p = state.products.find((x) => x.id === pid);
                    if (p) {
                      setPromoName(
                        template === 'BOGO'
                          ? `會員專享：${p.name} 買一送一`
                          : `限時促銷：${p.name} 第二件五折`,
                      );
                    }
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  {state.products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}（原價 NT${p.selling_price}）
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#0052A3] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#004082] disabled:opacity-45 transition-colors cursor-pointer"
            >
              <CheckCircleIcon className="w-4 h-4" />
              建立並立即啟用促銷活動
            </button>
          </form>
        </section>

        {/* Active Promotions Table */}
        <section className="lg:col-span-7 bg-white rounded-xl border border-slate-200/90 shadow-xs p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                促銷活動主檔（promotions 表）
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                結帳引擎僅套用 <code className="font-mono">is_active = true</code> 且於活動期間內之規則，單品自動擇優折抵。
              </p>
            </div>
            <span className="text-xs font-medium text-slate-500 tabular-nums">
              共 {state.promotions.length} 筆活動
            </span>
          </div>

          <div className="space-y-2.5">
            {state.promotions.map((promo) => {
              const badge = PROMO_TYPE_BADGE[promo.promo_type];
              return (
                <div
                  key={promo.id}
                  className={`rounded-lg border px-4 py-3 flex flex-wrap items-center justify-between gap-3 transition-colors ${
                    promo.is_active
                      ? 'border-slate-200 bg-white'
                      : 'border-slate-200/70 bg-slate-50 opacity-70'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900">
                        {promo.name}
                      </span>
                      <span
                        className={`inline-flex rounded-md border px-2 py-0.5 text-[10px] font-semibold ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1 font-mono break-all">
                      {promo.id} · value={promo.discount_value} · 條件：
                      {promo.target_condition ?? '無'}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onTogglePromotion(promo.id, !promo.is_active)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer shrink-0 ${
                      promo.is_active
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                        : 'bg-slate-100 text-slate-600 border-slate-300 hover:bg-slate-200'
                    }`}
                  >
                    {promo.is_active ? '● 啟用中' : '○ 已停用'}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
