/**
 * PX Mart ERP - Sales & Marketing Service Layer
 * Pure retail business rules, financial invariants, and API calls.
 * Strictly adheres to the 29-table / 250-column official schema in src/types/erp.ts.
 */

import type {
  AccountingPeriod,
  ChartOfAccount,
  Inventory,
  JournalEntry,
  JournalEntryLine,
  Product,
  ProductBatch,
  Promotion,
  PromotionPromoType,
  SalesOrder,
  SalesOrderChannel,
  SalesOrderItem,
  SalesPayment,
  SalesPaymentPaymentMethod,
  ScrapRecord,
} from '@/types/erp';
import type {
  CartDraftItem,
  CartPricingSummary,
  DailyFinanceSyncSummary,
  EnrichedBatchStock,
  FefoAllocationStep,
  JournalEntryDraft,
  MarketingErpState,
  NearExpiryTier,
  PricedCartItem,
} from '@/types/marketing-ui';

/** Avoid IEEE-754 floating-point drift on TWD/decimal(12,2) amounts. */
export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Compute remaining shelf-life hours for a product batch against a reference store clock.
 * - Because `product_batches.expiry_date` is SQL DATE (`YYYY-MM-DD`):
 *   - Same-day expiry uses 23:00 store closing cutoff (so at 16:30 remaining = 6.5h -> <= 8h -> 6折).
 *   - Next-day chilled/fresh expiry uses 12:00 next-day shelf check cutoff (so at 16:30 remaining = 19.5h -> 8~24h -> 8折).
 *   - Past dates yield negative hours (EXPIRED -> POS Hard Block).
 */
export function computeRemainingHours(
  expiryDate: string | null,
  referenceIsoTime: string,
): number {
  if (!expiryDate) return 9999;
  const refDate = new Date(referenceIsoTime);
  const refDayStr = referenceIsoTime.slice(0, 10);

  const [y, m, d] = expiryDate.split('-').map(Number);
  const [ry, rm, rd] = refDayStr.split('-').map(Number);
  const expDayMs = Date.UTC(y, m - 1, d);
  const refDayMs = Date.UTC(ry, rm - 1, rd);
  const dayDiff = Math.round((expDayMs - refDayMs) / (24 * 60 * 60 * 1000));

  let cutoffIso: string;
  if (dayDiff === 1) {
    // Next-day fresh/dairy shelf pull-off inspection window (12:00)
    cutoffIso = `${expiryDate}T12:00:00`;
  } else {
    // Store closing time cutoff (23:00)
    cutoffIso = `${expiryDate}T23:00:00`;
  }

  const cutoffDate = new Date(cutoffIso);
  const diffHours = (cutoffDate.getTime() - refDate.getTime()) / (1000 * 60 * 60);
  return Math.round(diffHours * 10) / 10;
}

/** Classify batch into PX Mart 惜食光 (Near-Expiry) tiers. */
export function classifyNearExpiryTier(
  remainingHours: number,
  product: Product,
): NearExpiryTier {
  if (remainingHours <= 0) return 'EXPIRED';
  // 惜食光主要針對生鮮、冷藏乳品/甜點/肉品與短效期烘焙麵包
  const isFreshOrShortShelf =
    product.storage_type === 'CHILLED' || product.shelf_life_days <= 7;
  if (!isFreshOrShortShelf) return 'NORMAL';
  if (remainingHours <= 8) return 'XSG_60';
  if (remainingHours <= 24) return 'XSG_80';
  return 'NORMAL';
}

/** Parse `BATCHES:id1,id2` from `promotions.target_condition`. */
export function parseTaggedBatches(targetCondition: string | null): string[] {
  if (!targetCondition) return [];
  const match = targetCondition.match(/BATCHES:([^;]+)/);
  if (!match || !match[1]) return [];
  return match[1]
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Check if a promotion is active at the current store clock. */
export function isPromotionCurrentlyActive(
  promo: Promotion,
  referenceIsoTime: string,
): boolean {
  if (!promo.is_active) return false;
  const now = new Date(referenceIsoTime).getTime();
  const start = new Date(promo.start_date.replace(' ', 'T')).getTime();
  const end = new Date(promo.end_date.replace(' ', 'T')).getTime();
  return now >= start && now <= end;
}

/** Find which active 惜食光 promotion currently tags a specific batch. */
export function findAppliedXsgPromoForBatch(
  batchId: string,
  promotions: Promotion[],
  referenceIsoTime: string,
): Promotion | null {
  const activeXsg = promotions.filter(
    (p) =>
      p.promo_type === 'DISCOUNT_RATE' &&
      (p.id.startsWith('PROMO-XSG') ||
        (p.target_condition ?? '').includes('NEAR_EXPIRY')) &&
      isPromotionCurrentlyActive(p, referenceIsoTime),
  );
  // Prefer deeper discount (e.g. 0.6 over 0.8) if tagged in both
  const matched = activeXsg
    .filter((p) => parseTaggedBatches(p.target_condition).includes(batchId))
    .sort((a, b) => a.discount_value - b.discount_value);
  return matched[0] ?? null;
}

/** Enrich inventory rows by joining `inventory` + `product_batches` + `products`. */
export function buildEnrichedStockList(
  inventoryList: Inventory[],
  batches: ProductBatch[],
  products: Product[],
  promotions: Promotion[],
  referenceIsoTime: string,
  locationFilter?: 'WAREHOUSE' | 'SALES_FLOOR',
): EnrichedBatchStock[] {
  const batchMap = new Map(batches.map((b) => [b.id, b]));
  const productMap = new Map(products.map((p) => [p.id, p]));

  return inventoryList
    .filter((inv) => !locationFilter || inv.storage_location === locationFilter)
    .map((inv) => {
      const batch = batchMap.get(inv.batch_id);
      if (!batch) return null;
      const product = productMap.get(batch.product_id);
      if (!product) return null;

      const remainingHours = computeRemainingHours(
        batch.expiry_date,
        referenceIsoTime,
      );
      const nearExpiryTier = classifyNearExpiryTier(remainingHours, product);
      const suggestedDiscountRate: 0.6 | 0.8 | null =
        nearExpiryTier === 'XSG_60'
          ? 0.6
          : nearExpiryTier === 'XSG_80'
            ? 0.8
            : null;
      const xsgPromo = findAppliedXsgPromoForBatch(
        batch.id,
        promotions,
        referenceIsoTime,
      );
      const effectiveUnitPrice = xsgPromo
        ? roundMoney(product.selling_price * xsgPromo.discount_value)
        : product.selling_price;

      return {
        inventory: inv,
        batch,
        product,
        remainingHours,
        nearExpiryTier,
        suggestedDiscountRate,
        appliedXsgPromoId: xsgPromo?.id ?? null,
        effectiveUnitPrice,
      };
    })
    .filter((item): item is EnrichedBatchStock => item !== null)
    .sort((a, b) => a.remainingHours - b.remainingHours);
}

/**
 * Plan FEFO / FIFO Warehouse -> Sales Floor replenishment steps.
 * Strictly prioritizes non-expired batches with earliest `product_batches.expiry_date`.
 */
export function planFefoReplenishment(
  productId: string,
  storeId: string,
  requestedQty: number,
  batches: ProductBatch[],
  inventoryList: Inventory[],
  referenceIsoTime: string,
): {
  steps: FefoAllocationStep[];
  totalAvailable: number;
  unfulfilledQty: number;
} {
  const productBatches = new Map(
    batches.filter((b) => b.product_id === productId).map((b) => [b.id, b]),
  );

  const eligibleWarehouse = inventoryList
    .filter(
      (inv) =>
        inv.store_id === storeId &&
        inv.storage_location === 'WAREHOUSE' &&
        inv.quantity > 0 &&
        productBatches.has(inv.batch_id),
    )
    .map((inv) => {
      const batch = productBatches.get(inv.batch_id)!;
      const remainingHours = computeRemainingHours(
        batch.expiry_date,
        referenceIsoTime,
      );
      return { inv, batch, remainingHours };
    })
    // Hard filter: never replenish expired stock onto SALES_FLOOR
    .filter((item) => item.remainingHours > 0)
    // FEFO / FIFO sort: earliest expiry_date first
    .sort((a, b) => {
      const aExp = a.batch.expiry_date ?? '9999-12-31';
      const bExp = b.batch.expiry_date ?? '9999-12-31';
      return aExp.localeCompare(bExp);
    });

  const totalAvailable = eligibleWarehouse.reduce(
    (sum, item) => sum + item.inv.quantity,
    0,
  );
  let remaining = Math.max(0, Math.floor(requestedQty));
  const steps: FefoAllocationStep[] = [];

  for (const item of eligibleWarehouse) {
    if (remaining <= 0) break;
    const allocated = Math.min(item.inv.quantity, remaining);
    steps.push({
      batch_id: item.batch.id,
      batch_number: item.batch.batch_number,
      expiry_date: item.batch.expiry_date,
      available_warehouse_qty: item.inv.quantity,
      allocated_qty: allocated,
    });
    remaining -= allocated;
  }

  return {
    steps,
    totalAvailable,
    unfulfilledQty: remaining,
  };
}

/**
 * Calculate cart totals, automatic promotion matching (惜食光 / BOGO / 第二件五折 / 滿額點數倍率),
 * and enforce `final_amount = subtotal_amount - discount_amount`.
 */
export function calculateCartPricing(
  cartItems: CartDraftItem[],
  promotions: Promotion[],
  batches: ProductBatch[],
  products: Product[],
  memberId: string | null,
  referenceIsoTime: string,
): CartPricingSummary {
  const batchMap = new Map(batches.map((b) => [b.id, b]));
  const productMap = new Map(products.map((p) => [p.id, p]));
  const activePromos = promotions.filter((p) =>
    isPromotionCurrentlyActive(p, referenceIsoTime),
  );

  let subtotalAmount = 0;
  let totalDiscountAmount = 0;
  let hasExpiredItem = false;
  const pricedItems: PricedCartItem[] = [];

  for (const draft of cartItems) {
    const product = productMap.get(draft.product_id);
    const batch = batchMap.get(draft.batch_id);
    if (!product || !batch || draft.quantity <= 0) continue;

    const remainingHours = computeRemainingHours(
      batch.expiry_date,
      referenceIsoTime,
    );
    const nearExpiryTier = classifyNearExpiryTier(remainingHours, product);
    if (nearExpiryTier === 'EXPIRED') {
      hasExpiredItem = true;
    }

    const originalSubtotal = roundMoney(product.selling_price * draft.quantity);

    // Evaluate all candidate monetary promotions for this line item and pick best discount
    interface Candidate {
      promoId: string;
      promoName: string;
      discount: number;
    }
    const candidates: Candidate[] = [];

    // 1. 惜食光 tagged promotion for this batch
    const xsgPromo = findAppliedXsgPromoForBatch(
      batch.id,
      activePromos,
      referenceIsoTime,
    );
    if (xsgPromo && nearExpiryTier !== 'EXPIRED') {
      const discountedUnit = roundMoney(
        product.selling_price * xsgPromo.discount_value,
      );
      const lineAfter = roundMoney(discountedUnit * draft.quantity);
      const disc = roundMoney(originalSubtotal - lineAfter);
      if (disc > 0) {
        candidates.push({
          promoId: xsgPromo.id,
          promoName: xsgPromo.name,
          discount: disc,
        });
      }
    }

    // 2. Product-targeted promotions (BOGO / 第二件五折 / general DISCOUNT_RATE)
    for (const promo of activePromos) {
      const cond = promo.target_condition ?? '';
      const matchesProduct =
        cond.includes(`PRODUCT:${product.id}`) ||
        cond.includes(`CATEGORY:${product.category}`);
      if (!matchesProduct) continue;

      if (promo.promo_type === 'BOGO' && draft.quantity >= 2) {
        const freeQty = Math.floor(draft.quantity / 2);
        const disc = roundMoney(freeQty * product.selling_price);
        if (disc > 0) {
          candidates.push({
            promoId: promo.id,
            promoName: promo.name,
            discount: disc,
          });
        }
      } else if (
        promo.promo_type === 'DISCOUNT_RATE' &&
        cond.includes('RULE:SECOND_ITEM_50_OFF') &&
        draft.quantity >= 2
      ) {
        const halfPriceQty = Math.floor(draft.quantity / 2);
        const disc = roundMoney(
          halfPriceQty * product.selling_price * (1 - promo.discount_value),
        );
        if (disc > 0) {
          candidates.push({
            promoId: promo.id,
            promoName: promo.name,
            discount: disc,
          });
        }
      } else if (
        promo.promo_type === 'DISCOUNT_RATE' &&
        !cond.includes('NEAR_EXPIRY') &&
        !cond.includes('SECOND_ITEM_50_OFF')
      ) {
        const discountedUnit = roundMoney(
          product.selling_price * promo.discount_value,
        );
        const disc = roundMoney(
          originalSubtotal - roundMoney(discountedUnit * draft.quantity),
        );
        if (disc > 0) {
          candidates.push({
            promoId: promo.id,
            promoName: promo.name,
            discount: disc,
          });
        }
      }
    }

    candidates.sort((a, b) => b.discount - a.discount);
    const best = candidates[0] ?? null;
    const itemDiscount = best ? best.discount : 0;
    const lineFinal = roundMoney(originalSubtotal - itemDiscount);
    const effectiveUnitPrice = roundMoney(lineFinal / draft.quantity);

    subtotalAmount = roundMoney(subtotalAmount + originalSubtotal);
    totalDiscountAmount = roundMoney(totalDiscountAmount + itemDiscount);

    pricedItems.push({
      product,
      batch,
      quantity: draft.quantity,
      original_subtotal: originalSubtotal,
      discount_amount: itemDiscount,
      line_final_amount: lineFinal,
      unit_price: effectiveUnitPrice,
      applied_promo_id: best ? best.promoId : null,
      applied_promo_name: best ? best.promoName : null,
      nearExpiryTier,
    });
  }

  const finalAmount = roundMoney(subtotalAmount - totalDiscountAmount);

  // Welfare points calculation (PX Mart rule: member_id required; base 3 pts per NT$100)
  let earnedPoints = 0;
  let pointsMultiplier = 1;
  let pointsPromoName: string | null = null;

  if (memberId && memberId.trim().length > 0 && finalAmount >= 100) {
    const basePoints = Math.floor(finalAmount / 100) * 3;
    const multiplierPromos = activePromos
      .filter((p) => p.promo_type === 'POINTS_MULTIPLIER')
      .filter((p) => {
        const cond = p.target_condition ?? '';
        const minSpendMatch = cond.match(/MIN_SPEND:(\d+)/);
        const minSpend = minSpendMatch ? Number(minSpendMatch[1]) : 0;
        return finalAmount >= minSpend;
      })
      .sort((a, b) => b.discount_value - a.discount_value);

    if (multiplierPromos[0]) {
      pointsMultiplier = multiplierPromos[0].discount_value;
      pointsPromoName = multiplierPromos[0].name;
    }
    earnedPoints = Math.round(basePoints * pointsMultiplier);
  }

  return {
    items: pricedItems,
    subtotal_amount: subtotalAmount,
    discount_amount: totalDiscountAmount,
    final_amount: finalAmount,
    earned_points: earnedPoints,
    points_multiplier: pointsMultiplier,
    points_promo_name: pointsPromoName,
    hasExpiredItem,
  };
}

/**
 * Official Scrap Cost Loss Invariant:
 * `cost_loss = scrap_qty * product_batches.unit_cost` (NEVER selling_price).
 */
export function calculateScrapCostLoss(
  scrapQty: number,
  batch: ProductBatch,
): number {
  return roundMoney(Math.max(0, scrapQty) * batch.unit_cost);
}

/**
 * Build daily Finance Module sync payload & balanced double-entry journal entries
 * (Sales revenue + discount contra-revenue + Scrap cost loss).
 */
export function buildDailyFinanceSummary(
  state: MarketingErpState,
): DailyFinanceSyncSummary {
  const {
    store_id,
    business_date,
    sales_orders,
    sales_order_items,
    sales_payments,
    scrap_records,
    products,
    promotions,
    chart_of_accounts,
    accounting_periods,
  } = state;

  const storeOrders = sales_orders.filter(
    (o) => o.store_id === store_id && o.created_at.startsWith(business_date),
  );
  const storeOrderIds = new Set(storeOrders.map((o) => o.id));
  const storeScraps = scrap_records.filter(
    (s) => s.store_id === store_id && s.created_at.startsWith(business_date),
  );

  const grossSalesSubtotal = roundMoney(
    storeOrders.reduce((s, o) => s + o.subtotal_amount, 0),
  );
  const totalDiscountAmount = roundMoney(
    storeOrders.reduce((s, o) => s + o.discount_amount, 0),
  );
  const netSalesFinalAmount = roundMoney(
    storeOrders.reduce((s, o) => s + o.final_amount, 0),
  );
  const totalEarnedPoints = storeOrders.reduce(
    (s, o) => s + o.earned_points,
    0,
  );

  // Split discount into 惜食光 vs Member promos using order items
  const productMap = new Map(products.map((p) => [p.id, p]));
  const promoMap = new Map(promotions.map((p) => [p.id, p]));
  let xsgDiscountAmount = 0;
  let memberPromoDiscountAmount = 0;

  for (const item of sales_order_items) {
    if (!storeOrderIds.has(item.order_id)) continue;
    const prod = productMap.get(item.product_id);
    if (!prod) continue;
    const itemDisc = roundMoney(
      prod.selling_price * item.quantity - item.unit_price * item.quantity,
    );
    if (itemDisc <= 0) continue;
    const promo = item.applied_promo_id
      ? promoMap.get(item.applied_promo_id)
      : null;
    if (
      promo &&
      (promo.id.startsWith('PROMO-XSG') ||
        (promo.target_condition ?? '').includes('NEAR_EXPIRY'))
    ) {
      xsgDiscountAmount = roundMoney(xsgDiscountAmount + itemDisc);
    } else {
      memberPromoDiscountAmount = roundMoney(
        memberPromoDiscountAmount + itemDisc,
      );
    }
  }

  // Payment breakdown from sales_payments
  const paymentBreakdown: Record<SalesPaymentPaymentMethod, number> = {
    CASH: 0,
    CREDIT_CARD: 0,
    PX_PAY: 0,
    E_PAYMENT: 0,
  };
  for (const pay of sales_payments) {
    if (!storeOrderIds.has(pay.order_id) || pay.payment_status !== 'SUCCESS') {
      continue;
    }
    const sign = pay.transaction_type === 'REFUND' ? -1 : 1;
    paymentBreakdown[pay.payment_method] = roundMoney(
      paymentBreakdown[pay.payment_method] + sign * pay.amount,
    );
  }

  const totalScrapQty = storeScraps.reduce((s, r) => s + r.scrap_qty, 0);
  const totalScrapCostLoss = roundMoney(
    storeScraps.reduce((s, r) => s + r.cost_loss, 0),
  );

  const openPeriod: AccountingPeriod =
    accounting_periods.find((p) => p.period_status === 'OPEN') ??
    accounting_periods[0];
  const coaMap = new Map<string, ChartOfAccount>(
    chart_of_accounts.map((c) => [c.id, c]),
  );
  const getCoa = (id: string, fallbackCode: string, fallbackName: string) => {
    const found = coaMap.get(id);
    return {
      account_id: found?.id ?? id,
      account_code: found?.account_code ?? fallbackCode,
      account_name: found?.account_name ?? fallbackName,
    };
  };

  // Build Daily Sales + Discount Journal Entry (source_type = 'SALES')
  const salesEntryId = `JE-SYNC-SALES-${business_date.replaceAll('-', '')}`;
  const cashTotal = paymentBreakdown.CASH;
  const nonCashTotal = roundMoney(
    paymentBreakdown.CREDIT_CARD +
      paymentBreakdown.PX_PAY +
      paymentBreakdown.E_PAYMENT,
  );
  // Ensure payment sum aligns with net_sales_final_amount
  const paymentResidual = roundMoney(
    netSalesFinalAmount - (cashTotal + nonCashTotal),
  );
  const effectiveCash = roundMoney(cashTotal + paymentResidual);

  const salesLines: JournalEntryDraft['lines'] = [];
  if (effectiveCash > 0) {
    const coa = getCoa('COA-1101', '1101', '現金與銀行存款');
    salesLines.push({
      id: `${salesEntryId}-L1`,
      journal_entry_id: salesEntryId,
      account_id: coa.account_id,
      account_code: coa.account_code,
      account_name: coa.account_name,
      debit_amount: effectiveCash,
      credit_amount: 0,
      line_description: '門市 POS 當日現金收款總額',
    });
  }
  if (nonCashTotal > 0) {
    const coa = getCoa('COA-1131', '1131', '應收信用卡與電子支付款項');
    salesLines.push({
      id: `${salesEntryId}-L2`,
      journal_entry_id: salesEntryId,
      account_id: coa.account_id,
      account_code: coa.account_code,
      account_name: coa.account_name,
      debit_amount: nonCashTotal,
      credit_amount: 0,
      line_description: `信用卡 ($${paymentBreakdown.CREDIT_CARD}) + PX Pay ($${paymentBreakdown.PX_PAY}) + 電子支付 ($${paymentBreakdown.E_PAYMENT})`,
    });
  }
  if (totalDiscountAmount > 0) {
    const coa = getCoa('COA-4102', '4102', '銷貨折讓');
    salesLines.push({
      id: `${salesEntryId}-L3`,
      journal_entry_id: salesEntryId,
      account_id: coa.account_id,
      account_code: coa.account_code,
      account_name: coa.account_name,
      debit_amount: totalDiscountAmount,
      credit_amount: 0,
      line_description: `促銷折讓（惜食光 $${xsgDiscountAmount} + 會員活動 $${memberPromoDiscountAmount}）`,
    });
  }
  if (grossSalesSubtotal > 0) {
    const coa = getCoa('COA-4101', '4101', '銷貨收入');
    salesLines.push({
      id: `${salesEntryId}-L4`,
      journal_entry_id: salesEntryId,
      account_id: coa.account_id,
      account_code: coa.account_code,
      account_name: coa.account_name,
      debit_amount: 0,
      credit_amount: grossSalesSubtotal,
      line_description: `當日銷貨原價總額（共 ${storeOrders.length} 筆訂單）`,
    });
  }

  const salesTotalDebit = roundMoney(
    salesLines.reduce((s, l) => s + l.debit_amount, 0),
  );
  const salesTotalCredit = roundMoney(
    salesLines.reduce((s, l) => s + l.credit_amount, 0),
  );

  const salesJournalDraft: JournalEntryDraft = {
    entry: {
      id: salesEntryId,
      voucher_no: `VCH-SALES-${business_date.replaceAll('-', '')}`,
      voucher_date: business_date,
      accounting_period_id: openPeriod.id,
      store_id,
      source_type: 'SALES',
      source_id: `DAILY-SALES-${store_id}-${business_date}`,
      description: `${store_id} 每日銷售營收與惜食光／會員折讓彙總傳票`,
      created_by: 'EMP-004',
      approved_by: null,
      approved_at: null,
      posting_status: 'DRAFT',
      posted_at: null,
    },
    lines: salesLines,
    total_debit: salesTotalDebit,
    total_credit: salesTotalCredit,
    is_balanced: salesTotalDebit === salesTotalCredit && salesTotalDebit > 0,
  };

  // Build Daily Scrap Loss Journal Entry (source_type = 'SCRAP')
  const scrapEntryId = `JE-SYNC-SCRAP-${business_date.replaceAll('-', '')}`;
  const scrapLines: JournalEntryDraft['lines'] = [];
  if (totalScrapCostLoss > 0) {
    const lossCoa = getCoa('COA-5120', '5120', '存貨報廢損失');
    const invCoa = getCoa('COA-1140', '1140', '存貨');
    scrapLines.push({
      id: `${scrapEntryId}-L1`,
      journal_entry_id: scrapEntryId,
      account_id: lossCoa.account_id,
      account_code: lossCoa.account_code,
      account_name: lossCoa.account_name,
      debit_amount: totalScrapCostLoss,
      credit_amount: 0,
      line_description: `當日過期與破損報廢成本損失（共 ${storeScraps.length} 單、${totalScrapQty} 件，依進價 unit_cost 計算）`,
    });
    scrapLines.push({
      id: `${scrapEntryId}-L2`,
      journal_entry_id: scrapEntryId,
      account_id: invCoa.account_id,
      account_code: invCoa.account_code,
      account_name: invCoa.account_name,
      debit_amount: 0,
      credit_amount: totalScrapCostLoss,
      line_description: '沖減門市存貨成本',
    });
  }

  const scrapTotalDebit = roundMoney(
    scrapLines.reduce((s, l) => s + l.debit_amount, 0),
  );
  const scrapTotalCredit = roundMoney(
    scrapLines.reduce((s, l) => s + l.credit_amount, 0),
  );

  const scrapJournalDraft: JournalEntryDraft = {
    entry: {
      id: scrapEntryId,
      voucher_no: `VCH-SCRAP-${business_date.replaceAll('-', '')}`,
      voucher_date: business_date,
      accounting_period_id: openPeriod.id,
      store_id,
      source_type: 'SCRAP',
      source_id: `DAILY-SCRAP-${store_id}-${business_date}`,
      description: `${store_id} 每日過期與破損商品報廢損耗彙總傳票`,
      created_by: 'EMP-004',
      approved_by: null,
      approved_at: null,
      posting_status: 'DRAFT',
      posted_at: null,
    },
    lines: scrapLines,
    total_debit: scrapTotalDebit,
    total_credit: scrapTotalCredit,
    is_balanced: scrapTotalDebit === scrapTotalCredit && scrapTotalDebit > 0,
  };

  return {
    business_date,
    store_id,
    accounting_period: openPeriod,
    total_orders_count: storeOrders.length,
    pos_orders_count: storeOrders.filter((o) => o.channel === 'POS_STORE')
      .length,
    px_go_orders_count: storeOrders.filter(
      (o) => o.channel === 'PX_GO_DELIVERY',
    ).length,
    gross_sales_subtotal: grossSalesSubtotal,
    total_discount_amount: totalDiscountAmount,
    xsg_discount_amount: xsgDiscountAmount,
    member_promo_discount_amount: memberPromoDiscountAmount,
    net_sales_final_amount: netSalesFinalAmount,
    total_earned_points: totalEarnedPoints,
    payment_breakdown: paymentBreakdown,
    total_scrap_qty: totalScrapQty,
    total_scrap_cost_loss: totalScrapCostLoss,
    sales_journal_draft: salesJournalDraft,
    scrap_journal_draft: scrapJournalDraft,
  };
}

// =============================================================================
// Client API Facade (calls Next.js App Router Route Handlers)
// =============================================================================

async function handleJson<T>(res: Response): Promise<T> {
  const rawText = await res.text();
  let payload: Record<string, unknown> | null = null;
  try {
    payload = rawText ? (JSON.parse(rawText) as Record<string, unknown>) : null;
  } catch {
    payload = null;
  }
  if (!res.ok) {
    const msg =
      (payload && typeof payload.error === 'string' && payload.error) ||
      rawText ||
      `API Error (${res.status})`;
    throw new Error(msg);
  }
  return payload as T;
}

export async function fetchMarketingState(): Promise<MarketingErpState> {
  const res = await fetch('/api/marketing/state', { cache: 'no-store' });
  return handleJson<MarketingErpState>(res);
}

export async function apiRequestFefoReplenishment(input: {
  store_id: string;
  product_id: string;
  requested_qty: number;
  employee_id: string;
  reference_time: string;
}): Promise<{ state: MarketingErpState; message: string }> {
  // TODO [Cross-Module -> Production]: 實際串接時呼叫生產模組 POST /api/production/replenishment，建立 replenishment_records 並依 FEFO 扣減 WAREHOUSE、增加 SALES_FLOOR 的 inventory.quantity
  const res = await fetch('/api/marketing/replenishment', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return handleJson(res);
}

export async function apiApplyXsgTag(input: {
  batch_ids: string[];
  discount_rate: 0.6 | 0.8;
  reference_time: string;
}): Promise<{ state: MarketingErpState; message: string }> {
  const res = await fetch('/api/marketing/promotions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode: 'APPLY_XSG_TAG', ...input }),
  });
  return handleJson(res);
}

export async function apiCreatePromotion(input: {
  name: string;
  promo_type: PromotionPromoType;
  discount_value: number;
  target_condition: string;
  start_date: string;
  end_date: string;
}): Promise<{ state: MarketingErpState; message: string }> {
  const res = await fetch('/api/marketing/promotions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode: 'CREATE_CUSTOM', ...input }),
  });
  return handleJson(res);
}

export async function apiTogglePromotion(input: {
  id: string;
  is_active: boolean;
}): Promise<{ state: MarketingErpState; message: string }> {
  const res = await fetch('/api/marketing/promotions', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return handleJson(res);
}

export async function apiSubmitCheckout(input: {
  store_id: string;
  channel: SalesOrderChannel;
  member_id: string | null;
  payment_method: SalesPaymentPaymentMethod;
  items: CartDraftItem[];
  reference_time: string;
}): Promise<{
  state: MarketingErpState;
  order: SalesOrder;
  order_items: SalesOrderItem[];
  payment: SalesPayment;
  message: string;
}> {
  // TODO [Cross-Module -> Production]: 呼叫 POST /api/production/inventory/deduct，依 store_id + batch_id + storage_location='SALES_FLOOR' 扣減 inventory.quantity 並更新 updated_at
  // TODO [Cross-Module -> Finance]: 呼叫 POST /api/finance/sales-payments 建立 sales_payments (order_id, payment_method, transaction_type='PAYMENT', amount, payment_status='SUCCESS')，供 store_daily_closings 與 journal_entries (source_type='SALES') 立帳
  // TODO [Cross-Module -> HR]: 非同步推送門市時段單量 (store_id, created_at) 供 work_schedules 尖峰排班預測參考
  const res = await fetch('/api/marketing/checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return handleJson(res);
}

export async function apiSubmitScrap(input: {
  store_id: string;
  product_id: string;
  batch_id: string;
  scrap_qty: number;
  reason: string;
  reference_time: string;
}): Promise<{
  state: MarketingErpState;
  scrap: ScrapRecord;
  message: string;
}> {
  // TODO [Cross-Module -> Production]: 呼叫 POST /api/production/inventory/deduct，依 store_id + batch_id 扣減 inventory.quantity (= scrap_qty)
  // TODO [Cross-Module -> Finance]: 呼叫 POST /api/finance/journal-entries，以 source_type='SCRAP', source_id=scrapRecord.id, store_id 立帳（借：存貨報廢損失 / 貸：存貨，金額 = scrapRecord.cost_loss）
  const res = await fetch('/api/marketing/scrap', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return handleJson(res);
}

export async function apiSyncDailyFinance(input: {
  store_id: string;
  reference_time: string;
}): Promise<{
  state: MarketingErpState;
  posted_entries: JournalEntry[];
  posted_lines: JournalEntryLine[];
  message: string;
}> {
  // TODO [Cross-Module -> Finance]: 呼叫 POST /api/finance/journal-entries/batch-daily，將當日銷售總額、折扣折讓與過期報廢損耗拋轉至財務會計模組（檢核 accounting_periods.period_status='OPEN' 與借貸平衡）
  const res = await fetch('/api/marketing/finance-sync', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return handleJson(res);
}

export async function apiResetDemoData(): Promise<MarketingErpState> {
  const res = await fetch('/api/marketing/reset', { method: 'POST' });
  return handleJson<MarketingErpState>(res);
}
