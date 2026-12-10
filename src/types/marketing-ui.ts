import type {
  AccountingPeriod,
  ChartOfAccount,
  Employee,
  Inventory,
  JournalEntry,
  JournalEntryLine,
  Product,
  ProductBatch,
  Promotion,
  ReplenishmentRecord,
  SalesOrder,
  SalesOrderItem,
  SalesPayment,
  SalesPaymentPaymentMethod,
  ScrapRecord,
} from './erp';

export type NearExpiryTier = 'EXPIRED' | 'XSG_60' | 'XSG_80' | 'NORMAL';

export interface EnrichedBatchStock {
  inventory: Inventory;
  batch: ProductBatch;
  product: Product;
  remainingHours: number;
  nearExpiryTier: NearExpiryTier;
  suggestedDiscountRate: 0.6 | 0.8 | null;
  appliedXsgPromoId: string | null;
  effectiveUnitPrice: number;
}

export interface FefoAllocationStep {
  batch_id: string;
  batch_number: string;
  expiry_date: string | null;
  available_warehouse_qty: number;
  allocated_qty: number;
}

export interface CartDraftItem {
  product_id: string;
  batch_id: string;
  quantity: number;
}

export interface PricedCartItem {
  product: Product;
  batch: ProductBatch;
  quantity: number;
  original_subtotal: number;
  discount_amount: number;
  line_final_amount: number;
  unit_price: number;
  applied_promo_id: string | null;
  applied_promo_name: string | null;
  nearExpiryTier: NearExpiryTier;
}

export interface CartPricingSummary {
  items: PricedCartItem[];
  subtotal_amount: number;
  discount_amount: number;
  final_amount: number;
  earned_points: number;
  points_multiplier: number;
  points_promo_name: string | null;
  hasExpiredItem: boolean;
}

export interface JournalEntryDraft {
  entry: JournalEntry;
  lines: Array<
    JournalEntryLine & {
      account_code: string;
      account_name: string;
    }
  >;
  total_debit: number;
  total_credit: number;
  is_balanced: boolean;
}

export interface DailyFinanceSyncSummary {
  business_date: string;
  store_id: string;
  accounting_period: AccountingPeriod;
  total_orders_count: number;
  pos_orders_count: number;
  px_go_orders_count: number;
  gross_sales_subtotal: number;
  total_discount_amount: number;
  xsg_discount_amount: number;
  member_promo_discount_amount: number;
  net_sales_final_amount: number;
  total_earned_points: number;
  payment_breakdown: Record<SalesPaymentPaymentMethod, number>;
  total_scrap_qty: number;
  total_scrap_cost_loss: number;
  sales_journal_draft: JournalEntryDraft;
  scrap_journal_draft: JournalEntryDraft;
}

export interface CrossModuleEventLog {
  id: string;
  timestamp: string;
  source_module: 'MARKETING';
  target_module: 'PRODUCTION' | 'FINANCE' | 'HR';
  action: string;
  target_tables: string[];
  payload_summary: string;
}

export interface MarketingErpState {
  store_id: string;
  business_date: string;
  employees: Employee[];
  products: Product[];
  product_batches: ProductBatch[];
  inventory: Inventory[];
  replenishment_records: ReplenishmentRecord[];
  promotions: Promotion[];
  sales_orders: SalesOrder[];
  sales_order_items: SalesOrderItem[];
  scrap_records: ScrapRecord[];
  sales_payments: SalesPayment[];
  chart_of_accounts: ChartOfAccount[];
  accounting_periods: AccountingPeriod[];
  journal_entries: JournalEntry[];
  journal_entry_lines: JournalEntryLine[];
  cross_module_logs: CrossModuleEventLog[];
}
