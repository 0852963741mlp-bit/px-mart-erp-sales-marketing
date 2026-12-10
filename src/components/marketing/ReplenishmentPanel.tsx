'use client';

import React, { useMemo, useState } from 'react';
import type { EnrichedBatchStock, MarketingErpState } from '@/types/marketing-ui';
import { planFefoReplenishment } from '@/services/marketing.service';
import { CheckCircleIcon, TruckIcon } from './Icons';

interface ReplenishmentPanelProps {
  state: MarketingErpState;
  warehouseStock: EnrichedBatchStock[];
  salesFloorStock: EnrichedBatchStock[];
  referenceTime: string;
  busy: boolean;
  onReplenish: (
    productId: string,
    requestedQty: number,
    employeeId: string,
  ) => Promise<void>;
}

const STORAGE_LABEL: Record<string, string> = {
  AMBIENT: '常溫',
  CHILLED: '冷藏 0~7°C',
  FROZEN: '冷凍 -18°C',
};

export function ReplenishmentPanel({
  state,
  warehouseStock,
  salesFloorStock,
  referenceTime,
  busy,
  onReplenish,
}: ReplenishmentPanelProps) {
  const productsWithWarehouse = useMemo(() => {
    const whIds = new Set(
      warehouseStock
        .filter((s) => s.inventory.quantity > 0)
        .map((s) => s.product.id),
    );
    return state.products.filter((p) => whIds.has(p.id));
  }, [state.products, warehouseStock]);

  const [selectedProductId, setSelectedProductId] = useState<string>(
    productsWithWarehouse[0]?.id ?? state.products[1]?.id ?? 'PROD-MK-002',
  );
  const [requestedQty, setRequestedQty] = useState<number>(15);
  const [employeeId, setEmployeeId] = useState<string>('EMP-003');

  const fefoPlan = useMemo(
    () =>
      planFefoReplenishment(
        selectedProductId,
        state.store_id,
        requestedQty,
        state.product_batches,
        state.inventory,
        referenceTime,
      ),
    [
      selectedProductId,
      state.store_id,
      requestedQty,
      state.product_batches,
      state.inventory,
      referenceTime,
    ],
  );

  const productMap = useMemo(
    () => new Map(state.products.map((p) => [p.id, p])),
    [state.products],
  );
  const batchMap = useMemo(
    () => new Map(state.product_batches.map((b) => [b.id, b])),
    [state.product_batches],
  );
  const empMap = useMemo(
    () => new Map(state.employees.map((e) => [e.id, e])),
    [state.employees],
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fefoPlan.steps.length === 0 || fefoPlan.unfulfilledQty > 0) return;
    await onReplenish(selectedProductId, requestedQty, employeeId);
  };

  return (
    <div className="space-y-6">
      {/* Top Grid: FEFO Request Form + Live Batch Allocation Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-5 bg-white rounded-xl border border-slate-200/90 shadow-xs p-5">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                <TruckIcon className="w-4 h-4 text-[#0052A3]" />
                門市向總倉申請要貨與上架（FEFO / FIFO）
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                依 <code className="font-mono text-slate-700">product_batches.expiry_date</code> 先到期先出原則自動配批，嚴禁調撥已過期批號。
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                申請要貨商品（僅列倉庫有庫存品項）
              </label>
              <select
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0052A3] focus:outline-none focus:ring-2 focus:ring-[#0052A3]/15"
              >
                {state.products.map((p) => {
                  const whSum = warehouseStock
                    .filter((w) => w.product.id === p.id)
                    .reduce((s, w) => s + w.inventory.quantity, 0);
                  const sfSum = salesFloorStock
                    .filter((w) => w.product.id === p.id)
                    .reduce((s, w) => s + w.inventory.quantity, 0);
                  return (
                    <option key={p.id} value={p.id}>
                      {p.name}（倉庫 {whSum} / 賣場 {sfSum} {p.unit}）
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  調撥上架數量
                </label>
                <input
                  type="number"
                  min={1}
                  max={Math.max(1, fefoPlan.totalAvailable)}
                  value={requestedQty}
                  onChange={(e) =>
                    setRequestedQty(Math.max(1, Number(e.target.value) || 1))
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-[#0052A3] focus:outline-none focus:ring-2 focus:ring-[#0052A3]/15"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  倉庫可調撥未過期上限：<span className="font-semibold text-slate-700 tabular-nums">{fefoPlan.totalAvailable}</span>
                </p>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  執行補貨員工（employee_id）
                </label>
                <select
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0052A3] focus:outline-none focus:ring-2 focus:ring-[#0052A3]/15"
                >
                  {state.employees
                    .filter((e) => e.store_id === state.store_id)
                    .map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.name}（{emp.department}）
                      </option>
                    ))}
                </select>
              </div>
            </div>

            <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600 space-y-1">
              <div className="font-medium text-slate-800">
                跨模組邊界契約（Marketing → Production）
              </div>
              <p>
                送出後將產生 <code className="font-mono text-[#0052A3]">replenishment_records</code>（<code className="font-mono">WAREHOUSE → SALES_FLOOR</code>），並由生產模組更新 <code className="font-mono text-[#0052A3]">inventory.quantity</code>。
              </p>
            </div>

            <button
              type="submit"
              disabled={
                busy ||
                fefoPlan.steps.length === 0 ||
                fefoPlan.unfulfilledQty > 0
              }
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#0052A3] px-4 py-2.5 text-sm font-medium text-white shadow-xs hover:bg-[#004082] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <TruckIcon className="w-4 h-4" />
              {busy ? '調撥處理中...' : '確認依 FEFO 原則調撥上架'}
            </button>
          </form>
        </section>

        {/* Live FEFO Allocation Preview */}
        <section className="lg:col-span-7 bg-white rounded-xl border border-slate-200/90 shadow-xs p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                即時 FEFO 自動配批預覽
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                若單一舊批號庫存不足，系統將自動跨批號依效期順序接續調撥。
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-xs font-medium text-emerald-700">
              <CheckCircleIcon className="w-3.5 h-3.5" />
              先進先出（先到期先出）
            </span>
          </div>

          {fefoPlan.steps.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
              此商品目前在倉庫中無可用未過期批號庫存。
            </div>
          ) : (
            <div className="space-y-3">
              {fefoPlan.steps.map((step, index) => (
                <div
                  key={step.batch_id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/70 px-4 py-3"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0052A3] text-xs font-semibold text-white tabular-nums">
                      {index + 1}
                    </span>
                    <div>
                      <div className="text-sm font-semibold text-slate-900 font-mono">
                        {step.batch_id}
                      </div>
                      <div className="text-xs text-slate-500">
                        供應商批號 {step.batch_number} · 有效期限{' '}
                        <span className="font-semibold text-amber-700 tabular-nums">
                          {step.expiry_date}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right tabular-nums">
                    <div className="text-sm font-bold text-[#0052A3]">
                      本次調撥 +{step.allocated_qty}
                    </div>
                    <div className="text-xs text-slate-500">
                      倉庫剩餘 {step.available_warehouse_qty} →{' '}
                      {step.available_warehouse_qty - step.allocated_qty}
                    </div>
                  </div>
                </div>
              ))}

              {fefoPlan.unfulfilledQty > 0 && (
                <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-2.5 text-xs text-red-700 font-medium">
                  倉庫總可用庫存不足，尚缺 {fefoPlan.unfulfilledQty} 件（請調降數量或向生產模組建立採購單 purchase_orders）。
                </div>
              )}
            </div>
          )}

          {/* Recent Replenishment History */}
          <div className="mt-6 pt-5 border-t border-slate-100">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
              近期補貨上架紀錄（replenishment_records）
            </h4>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="pb-2 pr-3 font-medium whitespace-nowrap">補貨單號</th>
                    <th className="pb-2 px-3 font-medium whitespace-nowrap">商品／批號</th>
                    <th className="pb-2 px-3 font-medium whitespace-nowrap">路線</th>
                    <th className="pb-2 px-3 font-medium text-right whitespace-nowrap">數量</th>
                    <th className="pb-2 px-3 font-medium whitespace-nowrap">經辦人</th>
                    <th className="pb-2 pl-3 font-medium whitespace-nowrap">時間</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {state.replenishment_records.slice(0, 6).map((rec) => {
                    const batch = batchMap.get(rec.batch_id);
                    const prod = batch ? productMap.get(batch.product_id) : null;
                    const emp = empMap.get(rec.employee_id);
                    return (
                      <tr key={rec.id} className="hover:bg-slate-50/80">
                        <td className="py-2 pr-3 font-mono text-slate-700 whitespace-nowrap">{rec.id}</td>
                        <td className="py-2 px-3">
                          <div className="font-medium text-slate-900">
                            {prod?.name ?? rec.batch_id}
                          </div>
                          <div className="font-mono text-[11px] text-slate-500">
                            {rec.batch_id}（效期 {batch?.expiry_date ?? '-'}）
                          </div>
                        </td>
                        <td className="py-2 px-3 text-slate-600 whitespace-nowrap">倉庫 → 賣場</td>
                        <td className="py-2 px-3 text-right font-semibold tabular-nums text-[#0052A3] whitespace-nowrap">
                          +{rec.replenishment_qty}
                        </td>
                        <td className="py-2 px-3 text-slate-700 whitespace-nowrap">{emp?.name ?? rec.employee_id}</td>
                        <td className="py-2 pl-3 tabular-nums text-slate-500 whitespace-nowrap">
                          {rec.replenished_at.slice(5, 16)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </div>

      {/* Full Inventory Matrix: Warehouse vs Sales Floor */}
      <section className="bg-white rounded-xl border border-slate-200/90 shadow-xs p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              門市即時批號庫存總覽（倉庫 WAREHOUSE vs 賣場 SALES_FLOOR）
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              資料關聯：<code className="font-mono">inventory.batch_id → product_batches.id → products.id</code>（嚴格符合官方 29 張表規範）。
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-600">
                <th className="px-3 py-2.5 font-medium">商品名稱</th>
                <th className="px-3 py-2.5 font-medium">溫層</th>
                <th className="px-3 py-2.5 font-medium">批號 (batch_id)</th>
                <th className="px-3 py-2.5 font-medium">存放位置</th>
                <th className="px-3 py-2.5 font-medium">有效期限</th>
                <th className="px-3 py-2.5 font-medium text-right">現有庫存</th>
                <th className="px-3 py-2.5 font-medium text-right">進價 / 售價</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {[...warehouseStock, ...salesFloorStock]
                .sort((a, b) =>
                  a.product.id.localeCompare(b.product.id) ||
                  (a.batch.expiry_date ?? '').localeCompare(
                    b.batch.expiry_date ?? '',
                  ),
                )
                .map((row) => (
                  <tr key={row.inventory.id} className="hover:bg-slate-50/80">
                    <td className="px-3 py-2.5 font-medium text-slate-900">
                      {row.product.name}
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">
                      {STORAGE_LABEL[row.product.storage_type]}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-slate-700">
                      {row.batch.id}
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`inline-flex rounded-md px-2 py-0.5 text-[11px] font-medium ${
                          row.inventory.storage_location === 'SALES_FLOOR'
                            ? 'bg-blue-50 text-[#0052A3] border border-blue-200'
                            : 'bg-slate-100 text-slate-700 border border-slate-200'
                        }`}
                      >
                        {row.inventory.storage_location === 'SALES_FLOOR'
                          ? '賣場 SALES_FLOOR'
                          : '倉庫 WAREHOUSE'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 tabular-nums">
                      <span
                        className={
                          row.nearExpiryTier === 'EXPIRED'
                            ? 'text-red-600 font-semibold'
                            : row.nearExpiryTier === 'XSG_60'
                              ? 'text-orange-600 font-semibold'
                              : row.nearExpiryTier === 'XSG_80'
                                ? 'text-amber-700 font-medium'
                                : 'text-slate-700'
                        }
                      >
                        {row.batch.expiry_date}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-slate-900">
                      {row.inventory.quantity} {row.product.unit}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-slate-600">
                      ${row.batch.unit_cost} / ${row.product.selling_price}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
