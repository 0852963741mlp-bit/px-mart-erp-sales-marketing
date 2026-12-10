/**
 * PX Mart ERP Official TypeScript Schema Types
 * Auto-generated from references/schema-catalog.json (v2.0.0)
 * DO NOT manually add, rename, or remove fields outside the 29-table team schema.
 */

// =============================================================================
// Module: MARKETING (行銷)
// =============================================================================

export type PromotionPromoType = 'DISCOUNT_RATE' | 'BOGO' | 'POINTS_MULTIPLIER';

/** 促銷活動表 (`promotions`) */
export interface Promotion {
  /** 活動編號 | PK */
  id: string;
  /** 活動名稱 */
  name: string;
  /** 促銷類型 */
  promo_type: PromotionPromoType;
  /** 折扣數值 */
  discount_value: number;
  /** 觸發條件 */
  target_condition: string | null;
  /** 活動開始時間 */
  start_date: string;
  /** 活動結束時間 */
  end_date: string;
  /** 是否啟用 */
  is_active: boolean;
}

export type SalesOrderChannel = 'POS_STORE' | 'PX_GO_DELIVERY';

/** 銷售訂單主表 (`sales_orders`) */
export interface SalesOrder {
  /** 訂單編號 | PK */
  id: string;
  /** 門市編號 | External -> stores.id */
  store_id: string;
  /** 銷售通路 */
  channel: SalesOrderChannel;
  /** 會員編號 | External -> members.id */
  member_id: string | null;
  /** 原價小計 */
  subtotal_amount: number;
  /** 促銷折讓金額 */
  discount_amount: number;
  /** 實收總金額 */
  final_amount: number;
  /** 本單贈送福利點數 */
  earned_points: number;
  /** 結帳時間 */
  created_at: string;
}

/** 銷售訂單明細表 (`sales_order_items`) */
export interface SalesOrderItem {
  /** 明細編號 | PK */
  id: string;
  /** 訂單編號 | FK -> sales_orders.id */
  order_id: string;
  /** 商品編號 | FK -> products.id */
  product_id: string;
  /** 批號 | FK -> product_batches.id */
  batch_id: string;
  /** 購買數量 */
  quantity: number;
  /** 成交單價 */
  unit_price: number;
  /** 套用促銷活動編號 | FK -> promotions.id */
  applied_promo_id: string | null;
}

/** 商品報廢單 (`scrap_records`) */
export interface ScrapRecord {
  /** 報廢單號 | PK */
  id: string;
  /** 門市編號 | External -> stores.id */
  store_id: string;
  /** 商品編號 | FK -> products.id */
  product_id: string;
  /** 批號 | FK -> product_batches.id */
  batch_id: string;
  /** 報廢數量 */
  scrap_qty: number;
  /** 報廢成本損失 */
  cost_loss: number;
  /** 報廢原因 */
  reason: string;
  /** 報廢時間 */
  created_at: string;
}

// =============================================================================
// Module: PRODUCTION (生產)
// =============================================================================

export type ProductStorageType = 'AMBIENT' | 'CHILLED' | 'FROZEN';

/** 商品基本資料表 (`products`) */
export interface Product {
  /** 商品編號 | PK */
  id: string;
  /** 商品條碼 */
  barcode: string;
  /** 商品名稱 */
  name: string;
  /** 商品類別 */
  category: string;
  /** 計量單位 */
  unit: string;
  /** 保存方式（常溫／冷藏／冷凍） */
  storage_type: ProductStorageType;
  /** 保存天數 */
  shelf_life_days: number;
  /** 商品售價 */
  selling_price: number;
  /** 是否販售 */
  is_active: boolean;
}

export type SupplierSupplierStatus = 'ACTIVE' | 'SUSPENDED' | 'TERMINATED';

/** 供應商資料表 (`suppliers`) */
export interface Supplier {
  /** 供應商編號 | PK */
  id: string;
  /** 供應商名稱 */
  name: string;
  /** 統一編號 */
  tax_id: string;
  /** 聯絡人 */
  contact_name: string;
  /** 聯絡電話 */
  phone: string;
  /** 供應商地址 */
  address: string;
  /** 付款條件 */
  payment_terms: number;
  /** 合作狀態 */
  supplier_status: SupplierSupplierStatus;
}

/** 商品批號資料表 (`product_batches`) */
export interface ProductBatch {
  /** 批號 | PK */
  id: string;
  /** 商品編號 | FK -> products.id */
  product_id: string;
  /** 供應商編號 | FK -> suppliers.id */
  supplier_id: string;
  /** 供應商批次號碼 */
  batch_number: string;
  /** 製造日期 */
  manufacture_date: string | null;
  /** 有效期限 */
  expiry_date: string | null;
  /** 批次單位成本 */
  unit_cost: number;
}

export type PurchaseOrderOrderStatus = 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'PARTIALLY_RECEIVED' | 'RECEIVED' | 'CANCELLED';

/** 採購訂單主表 (`purchase_orders`) */
export interface PurchaseOrder {
  /** 採購單號 | PK */
  id: string;
  /** 供應商編號 | FK -> suppliers.id */
  supplier_id: string;
  /** 收貨門市編號 | External -> stores.id */
  store_id: string;
  /** 採購經辦員工編號 | FK -> employees.id */
  employee_id: string;
  /** 訂購日期 */
  order_date: string;
  /** 預計到貨日期 */
  expected_delivery_date: string;
  /** 採購總金額 */
  total_amount: number;
  /** 採購狀態 */
  order_status: PurchaseOrderOrderStatus;
}

/** 採購訂單明細表 (`purchase_order_items`) */
export interface PurchaseOrderItem {
  /** 採購明細編號 | PK */
  id: string;
  /** 採購單號 | FK -> purchase_orders.id */
  purchase_order_id: string;
  /** 商品編號 | FK -> products.id */
  product_id: string;
  /** 訂購數量 */
  ordered_qty: number;
  /** 採購單價 */
  unit_cost: number;
  /** 明細小計 */
  subtotal_amount: number;
}

export type ReceivingRecordInspectionStatus = 'PASSED' | 'PARTIAL_PASS' | 'REJECTED';

/** 進貨驗收紀錄表 (`receiving_records`) */
export interface ReceivingRecord {
  /** 驗收紀錄編號 | PK */
  id: string;
  /** 採購明細編號 | FK -> purchase_order_items.id */
  purchase_order_item_id: string;
  /** 批號 | FK -> product_batches.id */
  batch_id: string;
  /** 驗收員工編號 | FK -> employees.id */
  employee_id: string;
  /** 實際到貨時間 */
  received_at: string;
  /** 到貨數量 */
  received_qty: number;
  /** 驗收合格數量 */
  accepted_qty: number;
  /** 驗收不合格數量 */
  rejected_qty: number;
  /** 驗收狀態 */
  inspection_status: ReceivingRecordInspectionStatus;
  /** 不合格原因 */
  rejection_reason: string | null;
}

export type InventoryStorageLocation = 'WAREHOUSE' | 'SALES_FLOOR';

/** 門市庫存資料表 (`inventory`) */
export interface Inventory {
  /** 庫存編號 | PK */
  id: string;
  /** 門市編號 | External -> stores.id */
  store_id: string;
  /** 批號 | FK -> product_batches.id */
  batch_id: string;
  /** 存放位置（倉庫／賣場） */
  storage_location: InventoryStorageLocation;
  /** 現有庫存數量 */
  quantity: number;
  /** 最後更新時間 */
  updated_at: string;
}

export type ReplenishmentRecordSourceLocation = 'WAREHOUSE' | 'SALES_FLOOR';
export type ReplenishmentRecordDestinationLocation = 'SALES_FLOOR' | 'WAREHOUSE';

/** 門市補貨紀錄表 (`replenishment_records`) */
export interface ReplenishmentRecord {
  /** 補貨紀錄編號 | PK */
  id: string;
  /** 門市編號 | External -> stores.id */
  store_id: string;
  /** 批號 | FK -> product_batches.id */
  batch_id: string;
  /** 補貨員工編號 | FK -> employees.id */
  employee_id: string;
  /** 來源位置（倉庫） */
  source_location: ReplenishmentRecordSourceLocation;
  /** 補貨位置（賣場） */
  destination_location: ReplenishmentRecordDestinationLocation;
  /** 補貨數量 */
  replenishment_qty: number;
  /** 補貨時間 */
  replenished_at: string;
}

export type StockCountCountStatus = 'IN_PROGRESS' | 'PENDING_APPROVAL' | 'APPROVED' | 'CANCELLED';

/** 庫存盤點主表 (`stock_counts`) */
export interface StockCount {
  /** 盤點單號 | PK */
  id: string;
  /** 門市編號 | External -> stores.id */
  store_id: string;
  /** 盤點負責員工編號 | FK -> employees.id */
  employee_id: string;
  /** 盤點日期 */
  count_date: string;
  /** 盤點狀態 */
  count_status: StockCountCountStatus;
  /** 覆核員工編號 | FK -> employees.id */
  approved_by: string | null;
  /** 覆核時間 */
  approved_at: string | null;
}

/** 庫存盤點明細表 (`stock_count_items`) */
export interface StockCountItem {
  /** 盤點明細編號 | PK */
  id: string;
  /** 盤點單號 | FK -> stock_counts.id */
  stock_count_id: string;
  /** 庫存編號 | FK -> inventory.id */
  inventory_id: string;
  /** 帳面庫存數量 */
  book_qty: number;
  /** 實際盤點數量 */
  actual_qty: number;
  /** 盤盈虧數量（實際減帳面） */
  difference_qty: number;
  /** 盤盈虧原因 */
  difference_reason: number | null;
}

// =============================================================================
// Module: HR (人力)
// =============================================================================

export type EmployeeEmployeeType = 'FULL_TIME' | 'PART_TIME';
export type EmployeeEmploymentStatus = 'ACTIVE' | 'ON_LEAVE' | 'RESIGNED';

/** 員工資訊表 (`employees`) */
export interface Employee {
  /** 員工編號 | PK */
  id: string;
  /** 所屬門市 | External -> stores.id */
  store_id: string;
  /** 員工姓名 */
  name: string;
  /** 員工類型（正職/PT） */
  employee_type: EmployeeEmployeeType;
  /** 所屬部門 */
  department: string;
  /** 聯絡電話 */
  phone: string;
  /** 到職日期 */
  hire_date: string;
  /** 在職狀態 */
  employment_status: EmployeeEmploymentStatus;
  /** 能力資格 */
  skills: string | null;
}

export type WorkScheduleShiftType = 'MORNING' | 'EVENING';

/** 員工排班表 (`work_schedules`) */
export interface WorkSchedule {
  /** 排班編號 | PK */
  id: string;
  /** 員工編號 | FK -> employees.id */
  employee_id: string;
  /** 當日排班門市 | External -> stores.id */
  store_id: string;
  /** 排班日期 */
  work_date: string;
  /** 班別（早班／晚班） */
  shift_type: WorkScheduleShiftType;
  /** 預計上班時間 */
  start_time: string;
  /** 預計下班時間 */
  end_time: string;
  /** 排班部門 */
  department: string;
}

export type AttendanceRecordAttendanceStatus = 'NORMAL' | 'LATE' | 'EARLY_LEAVE' | 'ABSENT' | 'LEAVE';

/** 出勤紀錄表 (`attendance_records`) */
export interface AttendanceRecord {
  /** 出勤編號 | PK */
  id: string;
  /** 員工編號 | FK -> employees.id */
  employee_id: string;
  /** 排班編號 | FK -> work_schedules.id */
  schedule_id: string;
  /** 實際上班時間 */
  clock_in: string | null;
  /** 實際下班時間 */
  clock_out: string | null;
  /** 實際工作時數 */
  actual_work_hours: number;
  /** 加班時數 */
  overtime_hours: number;
  /** 出勤狀態 */
  attendance_status: AttendanceRecordAttendanceStatus;
}

export type SupportRecordSupportStatus = 'PENDING' | 'APPROVED' | 'COMPLETED' | 'CANCELLED';

/** 支援紀錄表 (`support_records`) */
export interface SupportRecord {
  /** 支援編號 | PK */
  id: string;
  /** 支援員工編號 | FK -> employees.id */
  employee_id: string;
  /** 原門市 | External -> stores.id */
  original_store_id: string;
  /** 支援門市 | External -> stores.id */
  support_store_id: string;
  /** 原部門 */
  original_department: string;
  /** 支援部門 */
  support_department: string;
  /** 支援日期 */
  support_date: string;
  /** 支援開始時間 */
  start_time: string;
  /** 支援結束時間 */
  end_time: string;
  /** 支援時數 */
  support_hours: number;
  /** 支援狀態 */
  support_status: SupportRecordSupportStatus;
}

export type SalaryRecordPaymentStatus = 'DRAFT' | 'CONFIRMED' | 'PAID';

/** 薪資紀錄表 (`salary_records`) */
export interface SalaryRecord {
  /** 薪資編號 | PK */
  id: string;
  /** 員工編號 | FK -> employees.id */
  employee_id: string;
  /** 薪資歸屬門市 | External -> stores.id */
  store_id: string;
  /** 薪資年度 */
  salary_year: number;
  /** 薪資月份 */
  salary_month: number;
  /** 正職底薪 */
  base_salary: number | null;
  /** PT 時薪 */
  hourly_rate: number | null;
  /** 實際計薪工時 */
  total_work_hours: number;
  /** 加班時數 */
  overtime_hours: number;
  /** 加班費 */
  overtime_pay: number;
  /** 全勤獎金 */
  attendance_bonus: number;
  /** 其他津貼 */
  other_allowance: number;
  /** 扣款 */
  total_deduction: number;
  /** 實際應發薪資 */
  net_salary: number;
  /** 薪資狀態 */
  payment_status: SalaryRecordPaymentStatus;
}

// =============================================================================
// Module: FINANCE (財務)
// =============================================================================

export type ChartOfAccountAccountType = 'ASSET' | 'LIABILITY' | 'EQUITY' | 'REVENUE' | 'EXPENSE';
export type ChartOfAccountNormalBalance = 'DEBIT' | 'CREDIT';

/** 會計科目表 (`chart_of_accounts`) */
export interface ChartOfAccount {
  /** 科目編號 | PK */
  id: string;
  /** 科目代碼 */
  account_code: string;
  /** 科目名稱 */
  account_name: string;
  /** 科目類型（資產／負債／權益／收入／費用） */
  account_type: ChartOfAccountAccountType;
  /** 上層科目編號 | FK -> chart_of_accounts.id */
  parent_account_id: string | null;
  /** 正常餘額方向（借方／貸方） */
  normal_balance: ChartOfAccountNormalBalance;
  /** 是否啟用 */
  is_active: boolean;
}

export type AccountingPeriodPeriodStatus = 'OPEN' | 'CLOSED';

/** 會計期間表 (`accounting_periods`) */
export interface AccountingPeriod {
  /** 會計期間編號 | PK */
  id: string;
  /** 會計年度 */
  period_year: number;
  /** 會計月份 */
  period_month: number;
  /** 期間開始日期 */
  start_date: string;
  /** 期間結束日期 */
  end_date: string;
  /** 期間狀態（未關帳／已關帳） */
  period_status: AccountingPeriodPeriodStatus;
  /** 關帳員工編號 | FK -> employees.id */
  closed_by: string | null;
  /** 關帳時間 */
  closed_at: string | null;
}

export type JournalEntrySourceType = 'SALES' | 'SCRAP' | 'PURCHASE' | 'PAYROLL' | 'EXPENSE' | 'DAILY_CLOSING' | 'STOCK_COUNT' | 'MANUAL';
export type JournalEntryPostingStatus = 'DRAFT' | 'APPROVED' | 'POSTED' | 'VOID';

/** 會計傳票主表 (`journal_entries`) */
export interface JournalEntry {
  /** 傳票編號 | PK */
  id: string;
  /** 傳票號碼 */
  voucher_no: string;
  /** 傳票日期 */
  voucher_date: string;
  /** 會計期間編號 | FK -> accounting_periods.id */
  accounting_period_id: string;
  /** 所屬門市編號（可空，代表總公司） | External -> stores.id */
  store_id: string | null;
  /** 來源資料類型（銷售／採購／薪資／費用等） */
  source_type: JournalEntrySourceType;
  /** 來源資料編號 */
  source_id: string | null;
  /** 傳票摘要 */
  description: string;
  /** 建立員工編號 | FK -> employees.id */
  created_by: string;
  /** 覆核員工編號 | FK -> employees.id */
  approved_by: string | null;
  /** 覆核時間 */
  approved_at: string | null;
  /** 過帳狀態（草稿／已覆核／已過帳／作廢） */
  posting_status: JournalEntryPostingStatus;
  /** 過帳時間 */
  posted_at: string | null;
}

/** 會計分錄明細表 (`journal_entry_lines`) */
export interface JournalEntryLine {
  /** 分錄明細編號 | PK */
  id: string;
  /** 傳票編號 | FK -> journal_entries.id */
  journal_entry_id: string;
  /** 會計科目編號 | FK -> chart_of_accounts.id */
  account_id: string;
  /** 借方金額 */
  debit_amount: number;
  /** 貸方金額 */
  credit_amount: number;
  /** 分錄說明 */
  line_description: string;
}

export type SalesPaymentPaymentMethod = 'CASH' | 'CREDIT_CARD' | 'PX_PAY' | 'E_PAYMENT';
export type SalesPaymentTransactionType = 'PAYMENT' | 'REFUND';
export type SalesPaymentPaymentStatus = 'SUCCESS' | 'FAILED' | 'VOID';

/** 銷售收款紀錄表 (`sales_payments`) */
export interface SalesPayment {
  /** 收款紀錄編號 | PK */
  id: string;
  /** 銷售訂單編號 | FK -> sales_orders.id */
  order_id: string;
  /** 收款方式（現金／刷卡／電子支付等） */
  payment_method: SalesPaymentPaymentMethod;
  /** 交易類型（收款／退款） */
  transaction_type: SalesPaymentTransactionType;
  /** 交易金額 */
  amount: number;
  /** 收款狀態（成功／失敗／作廢） */
  payment_status: SalesPaymentPaymentStatus;
  /** 支付平台或刷卡交易序號 */
  transaction_reference: string | null;
  /** 收款時間 */
  paid_at: string;
}

export type StoreDailyClosingClosingStatus = 'OPEN' | 'PENDING_REVIEW' | 'CLOSED';

/** 門市日結表 (`store_daily_closings`) */
export interface StoreDailyClosing {
  /** 日結編號 | PK */
  id: string;
  /** 門市編號 | External -> stores.id */
  store_id: string;
  /** 營業日期 */
  business_date: string;
  /** 期初備用金 */
  opening_cash_amount: number;
  /** 系統應有現金 */
  system_cash_amount: number;
  /** 實際清點現金 */
  counted_cash_amount: number;
  /** 現金短溢額（實際減系統應有） */
  cash_difference: number;
  /** 系統刷卡金額 */
  system_card_amount: number;
  /** 刷卡機結帳金額 */
  actual_card_amount: number;
  /** 系統電子支付金額 */
  system_e_payment_amount: number;
  /** 電子支付對帳金額 */
  actual_e_payment_amount: number;
  /** 日結狀態（未結帳／已結帳／待覆核） */
  closing_status: StoreDailyClosingClosingStatus;
  /** 結帳員工編號 | FK -> employees.id */
  closed_by: string;
  /** 覆核員工編號 | FK -> employees.id */
  reviewed_by: string | null;
  /** 結帳時間 */
  closed_at: string | null;
}

export type ExpenseRecordPaymentMethod = 'CASH' | 'BANK_TRANSFER' | 'CREDIT_CARD' | 'PETTY_CASH';
export type ExpenseRecordExpenseStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'PAID';

/** 營業費用紀錄表 (`expense_records`) */
export interface ExpenseRecord {
  /** 費用紀錄編號 | PK */
  id: string;
  /** 費用歸屬門市編號（可空，代表總公司） | External -> stores.id */
  store_id: string | null;
  /** 申請員工編號 | FK -> employees.id */
  submitted_by: string;
  /** 費用發生日 */
  expense_date: string;
  /** 費用類別 */
  expense_category: string;
  /** 費用說明 */
  description: string;
  /** 費用金額 */
  amount: number;
  /** 付款方式（現金／轉帳／信用卡等） */
  payment_method: ExpenseRecordPaymentMethod;
  /** 發票或收據號碼 */
  receipt_number: string | null;
  /** 費用狀態（待審／核准／退回／已付款） */
  expense_status: ExpenseRecordExpenseStatus;
  /** 核准員工編號 | FK -> employees.id */
  approved_by: string | null;
  /** 實際付款時間 */
  paid_at: string | null;
}

export type AccountsPayablePayableStatus = 'UNPAID' | 'PARTIALLY_PAID' | 'PAID' | 'OVERDUE' | 'VOID';

/** 應付帳款主表 (`accounts_payable`) */
export interface AccountsPayable {
  /** 應付帳款編號 | PK */
  id: string;
  /** 供應商編號 | FK -> suppliers.id */
  supplier_id: string;
  /** 採購訂單編號（可空） | FK -> purchase_orders.id */
  purchase_order_id: string | null;
  /** 供應商發票號碼 */
  invoice_number: string;
  /** 發票日期 */
  invoice_date: string;
  /** 付款到期日 */
  due_date: string;
  /** 應付金額 */
  invoice_amount: number;
  /** 付款狀態（未付款／部分付款／已付款／逾期／作廢） */
  payable_status: AccountsPayablePayableStatus;
  /** 建檔時間 */
  created_at: string;
}

export type AccountsPayablePaymentPaymentMethod = 'BANK_TRANSFER' | 'CHECK' | 'CASH';

/** 應付帳款付款紀錄表 (`accounts_payable_payments`) */
export interface AccountsPayablePayment {
  /** 付款紀錄編號 | PK */
  id: string;
  /** 應付帳款編號 | FK -> accounts_payable.id */
  payable_id: string;
  /** 付款經辦員工編號 | FK -> employees.id */
  paid_by: string;
  /** 付款日期 */
  payment_date: string;
  /** 付款方式（轉帳／支票等） */
  payment_method: AccountsPayablePaymentPaymentMethod;
  /** 本次付款金額 */
  paid_amount: number;
  /** 銀行交易或支票號碼 */
  transaction_reference: string | null;
}

export type PayrollPaymentPaymentMethod = 'BANK_TRANSFER' | 'CASH';

/** 薪資付款紀錄表 (`payroll_payments`) */
export interface PayrollPayment {
  /** 薪資付款編號 | PK */
  id: string;
  /** 薪資紀錄編號 | FK -> salary_records.id */
  salary_record_id: string;
  /** 本次支付金額 */
  paid_amount: number;
  /** 付款方式（轉帳／現金等） */
  payment_method: PayrollPaymentPaymentMethod;
  /** 銀行交易序號 */
  transaction_reference: string | null;
  /** 實際付款時間 */
  paid_at: string;
}

/** Mapping from official SQL table name to TypeScript row interface */
export interface ErpTableMap {
  promotions: Promotion;
  sales_orders: SalesOrder;
  sales_order_items: SalesOrderItem;
  scrap_records: ScrapRecord;
  products: Product;
  suppliers: Supplier;
  product_batches: ProductBatch;
  purchase_orders: PurchaseOrder;
  purchase_order_items: PurchaseOrderItem;
  receiving_records: ReceivingRecord;
  inventory: Inventory;
  replenishment_records: ReplenishmentRecord;
  stock_counts: StockCount;
  stock_count_items: StockCountItem;
  employees: Employee;
  work_schedules: WorkSchedule;
  attendance_records: AttendanceRecord;
  support_records: SupportRecord;
  salary_records: SalaryRecord;
  chart_of_accounts: ChartOfAccount;
  accounting_periods: AccountingPeriod;
  journal_entries: JournalEntry;
  journal_entry_lines: JournalEntryLine;
  sales_payments: SalesPayment;
  store_daily_closings: StoreDailyClosing;
  expense_records: ExpenseRecord;
  accounts_payable: AccountsPayable;
  accounts_payable_payments: AccountsPayablePayment;
  payroll_payments: PayrollPayment;
}

export type ErpTableName = keyof ErpTableMap;
