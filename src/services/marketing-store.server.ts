import fs from 'node:fs';
import path from 'node:path';
import type {
  JournalEntry,
  JournalEntryLine,
  Promotion,
  PromotionPromoType,
  ReplenishmentRecord,
  SalesOrder,
  SalesOrderChannel,
  SalesOrderItem,
  SalesPayment,
  SalesPaymentPaymentMethod,
  ScrapRecord,
} from '@/types/erp';
import type {
  CartDraftItem,
  CrossModuleEventLog,
  MarketingErpState,
} from '@/types/marketing-ui';
import {
  buildDailyFinanceSummary,
  calculateCartPricing,
  calculateScrapCostLoss,
  parseTaggedBatches,
  planFefoReplenishment,
} from './marketing.service';

const MOCK_DATA_PATH = path.join(process.cwd(), 'db', 'mock_data.json');

declare global {
  // eslint-disable-next-line no-var
  var __PX_MART_MARKETING_STATE__: MarketingErpState | undefined;
}

function formatSqlTimestamp(isoTime: string): string {
  const cleaned = isoTime.replace('T', ' ').slice(0, 19);
  return cleaned.length === 16 ? `${cleaned}:00` : cleaned;
}

function loadFreshState(): MarketingErpState {
  const raw = fs.readFileSync(MOCK_DATA_PATH, 'utf-8');
  const parsed = JSON.parse(raw);

  const initialLogs: CrossModuleEventLog[] = [
    {
      id: 'EVT-INIT-001',
      timestamp: '2026-12-09 08:30:00',
      source_module: 'MARKETING',
      target_module: 'PRODUCTION',
      action: 'FEFO 補貨調撥上架（WAREHOUSE → SALES_FLOOR）',
      target_tables: ['replenishment_records', 'inventory'],
      payload_summary: 'REP-20261209-001：光泉全脂鮮乳 BATCH-MK-20261210 上架 24 瓶',
    },
    {
      id: 'EVT-INIT-002',
      timestamp: '2026-12-09 16:05:12',
      source_module: 'MARKETING',
      target_module: 'FINANCE',
      action: 'POS 結帳收款拋轉（含惜食光 6/8 折）',
      target_tables: ['sales_payments', 'journal_entries', 'journal_entry_lines'],
      payload_summary: 'ORD-20261209-0001：原價 $185 / 折讓 $56.8 / 實收 $128.2 (PX Pay)',
    },
    {
      id: 'EVT-INIT-003',
      timestamp: '2026-12-09 09:05:00',
      source_module: 'MARKETING',
      target_module: 'FINANCE',
      action: '過期生鮮報廢成本損失認列',
      target_tables: ['journal_entries', 'journal_entry_lines'],
      payload_summary: 'SCRAP-20261209-001：有機高麗菜 4 顆 × 進價 $35 = 損耗 $140',
    },
  ];

  return {
    store_id: 'STORE-TPE-001',
    business_date: '2026-12-09',
    employees: parsed.employees ?? [],
    products: parsed.products ?? [],
    product_batches: parsed.product_batches ?? [],
    inventory: parsed.inventory ?? [],
    replenishment_records: parsed.replenishment_records ?? [],
    promotions: parsed.promotions ?? [],
    sales_orders: parsed.sales_orders ?? [],
    sales_order_items: parsed.sales_order_items ?? [],
    scrap_records: parsed.scrap_records ?? [],
    sales_payments: parsed.sales_payments ?? [],
    chart_of_accounts: parsed.chart_of_accounts ?? [],
    accounting_periods: parsed.accounting_periods ?? [],
    journal_entries: parsed.journal_entries ?? [],
    journal_entry_lines: parsed.journal_entry_lines ?? [],
    cross_module_logs: initialLogs,
  };
}

export function getMarketingState(): MarketingErpState {
  if (!globalThis.__PX_MART_MARKETING_STATE__) {
    globalThis.__PX_MART_MARKETING_STATE__ = loadFreshState();
  }
  return globalThis.__PX_MART_MARKETING_STATE__;
}

export function resetMarketingState(): MarketingErpState {
  globalThis.__PX_MART_MARKETING_STATE__ = loadFreshState();
  return globalThis.__PX_MART_MARKETING_STATE__;
}

function appendLog(
  state: MarketingErpState,
  target_module: 'PRODUCTION' | 'FINANCE' | 'HR',
  action: string,
  target_tables: string[],
  payload_summary: string,
  timestamp: string,
) {
  state.cross_module_logs.unshift({
    id: `EVT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp,
    source_module: 'MARKETING',
    target_module,
    action,
    target_tables,
    payload_summary,
  });
}

export function executeFefoReplenishment(input: {
  store_id: string;
  product_id: string;
  requested_qty: number;
  employee_id: string;
  reference_time: string;
}): { state: MarketingErpState; createdRecords: ReplenishmentRecord[] } {
  const state = getMarketingState();
  if (input.requested_qty <= 0) {
    throw new Error('要貨補貨數量必須大於 0');
  }

  const plan = planFefoReplenishment(
    input.product_id,
    input.store_id,
    input.requested_qty,
    state.product_batches,
    state.inventory,
    input.reference_time,
  );

  if (plan.steps.length === 0) {
    throw new Error('總倉／門市倉庫目前無未過期之可調撥批號庫存');
  }
  if (plan.unfulfilledQty > 0) {
    throw new Error(
      `倉庫可調撥未過期庫存不足（申請 ${input.requested_qty}，倉庫可用 ${plan.totalAvailable}）`,
    );
  }

  const ts = formatSqlTimestamp(input.reference_time);
  const createdRecords: ReplenishmentRecord[] = [];
  const productName =
    state.products.find((p) => p.id === input.product_id)?.name ??
    input.product_id;

  // TODO [Cross-Module -> Production]: 實際部署時改為呼叫生產模組 API POST /api/production/replenishment，行銷模組不直接寫入 replenishment_records 與 inventory
  for (const step of plan.steps) {
    const whInv = state.inventory.find(
      (i) =>
        i.store_id === input.store_id &&
        i.batch_id === step.batch_id &&
        i.storage_location === 'WAREHOUSE',
    );
    if (!whInv || whInv.quantity < step.allocated_qty) {
      throw new Error(`批號 ${step.batch_id} 倉庫庫存不足，無法執行調撥`);
    }
    whInv.quantity -= step.allocated_qty;
    whInv.updated_at = ts;

    const sfInv = state.inventory.find(
      (i) =>
        i.store_id === input.store_id &&
        i.batch_id === step.batch_id &&
        i.storage_location === 'SALES_FLOOR',
    );
    if (sfInv) {
      sfInv.quantity += step.allocated_qty;
      sfInv.updated_at = ts;
    } else {
      state.inventory.push({
        id: `INV-${input.store_id.slice(-3)}-${step.batch_id.slice(-6)}-SF-${Date.now().toString().slice(-3)}`,
        store_id: input.store_id,
        batch_id: step.batch_id,
        storage_location: 'SALES_FLOOR',
        quantity: step.allocated_qty,
        updated_at: ts,
      });
    }

    const repRecord: ReplenishmentRecord = {
      id: `REP-${state.business_date.replaceAll('-', '')}-${String(state.replenishment_records.length + 1).padStart(3, '0')}`,
      store_id: input.store_id,
      batch_id: step.batch_id,
      employee_id: input.employee_id,
      source_location: 'WAREHOUSE',
      destination_location: 'SALES_FLOOR',
      replenishment_qty: step.allocated_qty,
      replenished_at: ts,
    };
    state.replenishment_records.unshift(repRecord);
    createdRecords.push(repRecord);
  }

  appendLog(
    state,
    'PRODUCTION',
    '門市向總倉申請 FEFO 調撥上架',
    ['replenishment_records', 'inventory'],
    `${productName} 共調撥 ${input.requested_qty} 件（依效期優先分配 ${plan.steps.map((s) => `${s.batch_id}×${s.allocated_qty}`).join('、')}）`,
    ts,
  );

  return { state, createdRecords };
}

export function executeApplyXsgTag(input: {
  batch_ids: string[];
  discount_rate: 0.6 | 0.8;
  reference_time: string;
}): { state: MarketingErpState; promo: Promotion } {
  const state = getMarketingState();
  const targetPromoId =
    input.discount_rate === 0.6 ? 'PROMO-XSG-60' : 'PROMO-XSG-80';
  const otherPromoId =
    input.discount_rate === 0.6 ? 'PROMO-XSG-80' : 'PROMO-XSG-60';

  let promo = state.promotions.find((p) => p.id === targetPromoId);
  if (!promo) {
    promo = {
      id: targetPromoId,
      name:
        input.discount_rate === 0.6
          ? '惜食光 6 折（距離到期 ≤ 8 小時）'
          : '惜食光 8 折（距離到期 8~24 小時）',
      promo_type: 'DISCOUNT_RATE',
      discount_value: input.discount_rate,
      target_condition:
        input.discount_rate === 0.6
          ? 'NEAR_EXPIRY_LTE_8H;BATCHES:'
          : 'NEAR_EXPIRY_8_TO_24H;BATCHES:',
      start_date: '2026-12-09 00:00:00',
      end_date: '2026-12-11 23:59:59',
      is_active: true,
    };
    state.promotions.unshift(promo);
  }

  // Merge new batch_ids into target promo and remove them from the other XSG tier
  const existing = new Set(parseTaggedBatches(promo.target_condition));
  for (const id of input.batch_ids) {
    existing.add(id);
  }
  const prefix =
    input.discount_rate === 0.6
      ? 'NEAR_EXPIRY_LTE_8H'
      : 'NEAR_EXPIRY_8_TO_24H';
  promo.target_condition = `${prefix};BATCHES:${Array.from(existing).join(',')}`;
  promo.is_active = true;

  const otherPromo = state.promotions.find((p) => p.id === otherPromoId);
  if (otherPromo) {
    const otherBatches = parseTaggedBatches(otherPromo.target_condition).filter(
      (b) => !input.batch_ids.includes(b),
    );
    const otherPrefix =
      otherPromoId === 'PROMO-XSG-60'
        ? 'NEAR_EXPIRY_LTE_8H'
        : 'NEAR_EXPIRY_8_TO_24H';
    otherPromo.target_condition = `${otherPrefix};BATCHES:${otherBatches.join(',')}`;
  }

  return { state, promo };
}

export function executeCreatePromotion(input: {
  name: string;
  promo_type: PromotionPromoType;
  discount_value: number;
  target_condition: string;
  start_date: string;
  end_date: string;
}): { state: MarketingErpState; promo: Promotion } {
  const state = getMarketingState();
  const promo: Promotion = {
    id: `PROMO-CUSTOM-${String(state.promotions.length + 1).padStart(3, '0')}`,
    name: input.name.trim(),
    promo_type: input.promo_type,
    discount_value: input.discount_value,
    target_condition: input.target_condition.trim() || null,
    start_date: formatSqlTimestamp(input.start_date),
    end_date: formatSqlTimestamp(input.end_date),
    is_active: true,
  };
  state.promotions.unshift(promo);
  return { state, promo };
}

export function executeTogglePromotion(
  id: string,
  isActive: boolean,
): MarketingErpState {
  const state = getMarketingState();
  const promo = state.promotions.find((p) => p.id === id);
  if (!promo) throw new Error(`找不到促銷活動 ${id}`);
  promo.is_active = isActive;
  return state;
}

export function executeCheckout(input: {
  store_id: string;
  channel: SalesOrderChannel;
  member_id: string | null;
  payment_method: SalesPaymentPaymentMethod;
  items: CartDraftItem[];
  reference_time: string;
}): {
  state: MarketingErpState;
  order: SalesOrder;
  orderItems: SalesOrderItem[];
  payment: SalesPayment;
} {
  const state = getMarketingState();
  if (!input.items.length) {
    throw new Error('購物車內尚無商品');
  }

  const pricing = calculateCartPricing(
    input.items,
    state.promotions,
    state.product_batches,
    state.products,
    input.member_id,
    input.reference_time,
  );

  if (pricing.hasExpiredItem) {
    throw new Error(
      '購物車內包含已過期批號商品！依全聯食安規範強制禁止結帳，請轉入「商品報廢單」處理。',
    );
  }

  // Validate non-negative inventory invariant before committing
  for (const line of pricing.items) {
    const sfInv = state.inventory.find(
      (i) =>
        i.store_id === input.store_id &&
        i.batch_id === line.batch.id &&
        i.storage_location === 'SALES_FLOOR',
    );
    if (!sfInv || sfInv.quantity < line.quantity) {
      throw new Error(
        `商品「${line.product.name}」批號 ${line.batch.id} 賣場庫存不足（現有 ${sfInv?.quantity ?? 0}，欲結帳 ${line.quantity}）`,
      );
    }
  }

  const ts = formatSqlTimestamp(input.reference_time);
  const seq = String(state.sales_orders.length + 1).padStart(4, '0');
  const orderId = `ORD-${state.business_date.replaceAll('-', '')}-${seq}`;

  // 1. Marketing own tables write: sales_orders + sales_order_items
  const order: SalesOrder = {
    id: orderId,
    store_id: input.store_id,
    channel: input.channel,
    member_id: input.member_id?.trim() ? input.member_id.trim() : null,
    subtotal_amount: pricing.subtotal_amount,
    discount_amount: pricing.discount_amount,
    final_amount: pricing.final_amount,
    earned_points: pricing.earned_points,
    created_at: ts,
  };
  state.sales_orders.unshift(order);

  const orderItems: SalesOrderItem[] = pricing.items.map((line, idx) => ({
    id: `SOI-${seq}-${idx + 1}`,
    order_id: orderId,
    product_id: line.product.id,
    batch_id: line.batch.id,
    quantity: line.quantity,
    unit_price: line.unit_price,
    applied_promo_id: line.applied_promo_id,
  }));
  state.sales_order_items.unshift(...orderItems);

  // 2. Cross-module -> Production: deduct SALES_FLOOR inventory
  // TODO [Cross-Module -> Production]: 呼叫 POST /api/production/inventory/deduct，依 store_id + batch_id + storage_location='SALES_FLOOR' 扣減 inventory.quantity 並更新 updated_at
  for (const line of pricing.items) {
    const sfInv = state.inventory.find(
      (i) =>
        i.store_id === input.store_id &&
        i.batch_id === line.batch.id &&
        i.storage_location === 'SALES_FLOOR',
    )!;
    sfInv.quantity -= line.quantity;
    sfInv.updated_at = ts;
  }

  // 3. Cross-module -> Finance: create sales_payments record
  // TODO [Cross-Module -> Finance]: 呼叫 POST /api/finance/sales-payments 建立 sales_payments (order_id, payment_method, transaction_type='PAYMENT', amount, payment_status='SUCCESS')，供 store_daily_closings 與 journal_entries (source_type='SALES') 立帳
  const payment: SalesPayment = {
    id: `SPAY-${state.business_date.replaceAll('-', '')}-${seq}`,
    order_id: orderId,
    payment_method: input.payment_method,
    transaction_type: 'PAYMENT',
    amount: order.final_amount,
    payment_status: 'SUCCESS',
    transaction_reference: `${input.payment_method}-${Date.now().toString().slice(-8)}`,
    paid_at: ts,
  };
  state.sales_payments.unshift(payment);

  // 4. Cross-module -> HR: notify store peak order volume
  // TODO [Cross-Module -> HR]: 非同步推送門市時段單量 (store_id, created_at) 供 work_schedules 尖峰排班預測參考
  appendLog(
    state,
    'PRODUCTION',
    `${input.channel === 'POS_STORE' ? 'POS 結帳' : '小時達揀貨結帳'} 扣減賣場批號庫存`,
    ['inventory'],
    `${orderId}：扣減 ${pricing.items.map((i) => `${i.product.name}(${i.batch.id})×${i.quantity}`).join('、')}`,
    ts,
  );
  appendLog(
    state,
    'FINANCE',
    '結帳收款與銷貨折讓拋轉財務模組',
    ['sales_payments', 'store_daily_closings', 'journal_entries'],
    `${orderId} (${input.payment_method})：原價 $${order.subtotal_amount} / 折讓 $${order.discount_amount} / 實收 $${order.final_amount}`,
    ts,
  );
  appendLog(
    state,
    'HR',
    '非同步推送門市時段訂單量',
    ['work_schedules'],
    `門市 ${input.store_id} 於 ${ts} 完成 1 筆 ${input.channel} 訂單（供尖峰排班參考）`,
    ts,
  );

  return { state, order, orderItems, payment };
}

export function executeScrapRecord(input: {
  store_id: string;
  product_id: string;
  batch_id: string;
  scrap_qty: number;
  reason: string;
  reference_time: string;
}): { state: MarketingErpState; scrap: ScrapRecord } {
  const state = getMarketingState();
  if (input.scrap_qty <= 0) {
    throw new Error('報廢數量必須大於 0');
  }
  if (!input.reason.trim()) {
    throw new Error('請填寫報廢原因（如：過期報廢 / 包裝破損）');
  }

  const batch = state.product_batches.find((b) => b.id === input.batch_id);
  if (!batch) {
    throw new Error(`找不到商品批號 ${input.batch_id}`);
  }

  // Prefer SALES_FLOOR stock, fallback to WAREHOUSE if needed
  const inv =
    state.inventory.find(
      (i) =>
        i.store_id === input.store_id &&
        i.batch_id === input.batch_id &&
        i.storage_location === 'SALES_FLOOR' &&
        i.quantity >= input.scrap_qty,
    ) ??
    state.inventory.find(
      (i) =>
        i.store_id === input.store_id &&
        i.batch_id === input.batch_id &&
        i.quantity >= input.scrap_qty,
    );

  if (!inv) {
    throw new Error(
      `批號 ${input.batch_id} 現有庫存不足，無法開立 ${input.scrap_qty} 件報廢單`,
    );
  }

  const ts = formatSqlTimestamp(input.reference_time);
  const costLoss = calculateScrapCostLoss(input.scrap_qty, batch);
  const seq = String(state.scrap_records.length + 1).padStart(3, '0');
  const scrap: ScrapRecord = {
    id: `SCRAP-${state.business_date.replaceAll('-', '')}-${seq}`,
    store_id: input.store_id,
    product_id: input.product_id,
    batch_id: input.batch_id,
    scrap_qty: input.scrap_qty,
    cost_loss: costLoss,
    reason: input.reason.trim(),
    created_at: ts,
  };

  // 1. Marketing own table write: scrap_records
  state.scrap_records.unshift(scrap);

  // 2. Cross-module -> Production: deduct inventory
  // TODO [Cross-Module -> Production]: 呼叫 POST /api/production/inventory/deduct，依 store_id + batch_id 扣減 inventory.quantity (= scrap_qty)
  inv.quantity -= input.scrap_qty;
  inv.updated_at = ts;

  const productName =
    state.products.find((p) => p.id === input.product_id)?.name ??
    input.product_id;

  // 3. Cross-module -> Finance: scrap loss journal entry hook
  // TODO [Cross-Module -> Finance]: 呼叫 POST /api/finance/journal-entries，以 source_type='SCRAP', source_id=scrapRecord.id, store_id 立帳（借：存貨報廢損失 / 貸：存貨，金額 = scrapRecord.cost_loss）
  appendLog(
    state,
    'PRODUCTION',
    '商品報廢扣減門市批號庫存',
    ['inventory'],
    `${scrap.id}：${productName} (${scrap.batch_id}) 扣減 ${scrap.scrap_qty} 件`,
    ts,
  );
  appendLog(
    state,
    'FINANCE',
    '商品報廢成本損失拋轉財務立帳',
    ['journal_entries', 'journal_entry_lines'],
    `${scrap.id}：借 5120 存貨報廢損失 $${costLoss} / 貸 1140 存貨 $${costLoss}（依進價 $${batch.unit_cost} 計算）`,
    ts,
  );

  return { state, scrap };
}

export function executeDailyFinanceSync(input: {
  store_id: string;
  reference_time: string;
}): {
  state: MarketingErpState;
  postedEntries: JournalEntry[];
  postedLines: JournalEntryLine[];
} {
  const state = getMarketingState();
  const summary = buildDailyFinanceSummary(state);

  if (summary.accounting_period.period_status !== 'OPEN') {
    throw new Error(
      `會計期間 ${summary.accounting_period.id} 已關帳（CLOSED），禁止過帳傳票！`,
    );
  }

  const ts = formatSqlTimestamp(input.reference_time);
  const postedEntries: JournalEntry[] = [];
  const postedLines: JournalEntryLine[] = [];

  // TODO [Cross-Module -> Finance]: 實際部署時改為呼叫財務模組 POST /api/finance/journal-entries，由財務系統完成審核與過帳
  const drafts = [summary.sales_journal_draft, summary.scrap_journal_draft];
  for (const draft of drafts) {
    if (draft.lines.length === 0) continue;
    if (!draft.is_balanced) {
      throw new Error(`傳票 ${draft.entry.voucher_no} 借貸不平，禁止拋轉！`);
    }

    const entryId = `${draft.entry.id}-${Date.now().toString().slice(-4)}`;
    const entry: JournalEntry = {
      ...draft.entry,
      id: entryId,
      voucher_no: `${draft.entry.voucher_no}-${String(state.journal_entries.length + 1).padStart(2, '0')}`,
      approved_by: 'EMP-004',
      approved_at: ts,
      posting_status: 'POSTED',
      posted_at: ts,
    };
    const lines: JournalEntryLine[] = draft.lines.map((l, idx) => ({
      id: `JEL-SYNC-${Date.now().toString().slice(-4)}-${idx + 1}`,
      journal_entry_id: entryId,
      account_id: l.account_id,
      debit_amount: l.debit_amount,
      credit_amount: l.credit_amount,
      line_description: l.line_description,
    }));

    state.journal_entries.unshift(entry);
    state.journal_entry_lines.unshift(...lines);
    postedEntries.push(entry);
    postedLines.push(...lines);
  }

  appendLog(
    state,
    'FINANCE',
    '每日行銷彙總拋轉財務總帳（銷售＋折讓＋報廢損耗）',
    ['journal_entries', 'journal_entry_lines'],
    `已產生 ${postedEntries.length} 張借貸平衡傳票：銷售原價 $${summary.gross_sales_subtotal}、折讓 $${summary.total_discount_amount}、報廢損耗 $${summary.total_scrap_cost_loss}`,
    ts,
  );

  return { state, postedEntries, postedLines };
}
