-- =============================================================================
-- PX Mart ERP Database Schema DDL (MYSQL)
-- Source: references/schema-catalog.json (v2.0.0)
-- Scope : all (29 tables)
-- NOTE  : store_id / original_store_id / support_store_id / member_id are
--         indexed VARCHAR(64) external references (stores & members master
--         tables are not yet modeled in the 29-table team consensus schema).
-- =============================================================================

SET NAMES utf8mb4;

-- [HR] employees (員工資訊表)
CREATE TABLE IF NOT EXISTS employees (
    id VARCHAR(64) PRIMARY KEY COMMENT '員工編號',
    store_id VARCHAR(64) NOT NULL COMMENT '所屬門市', -- External ref: stores.id
    name VARCHAR(128) NOT NULL COMMENT '員工姓名',
    employee_type VARCHAR(32) NOT NULL CHECK (employee_type IN ('FULL_TIME', 'PART_TIME')) COMMENT '員工類型（正職/PT）',
    department VARCHAR(128) NOT NULL COMMENT '所屬部門',
    phone VARCHAR(128) NOT NULL COMMENT '聯絡電話',
    hire_date DATE NOT NULL COMMENT '到職日期',
    employment_status VARCHAR(32) NOT NULL CHECK (employment_status IN ('ACTIVE', 'ON_LEAVE', 'RESIGNED')) COMMENT '在職狀態',
    skills TEXT COMMENT '能力資格'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='員工資訊表';
CREATE INDEX idx_employees_store_id ON employees (store_id);

-- [PRODUCTION] products (商品基本資料表)
CREATE TABLE IF NOT EXISTS products (
    id VARCHAR(64) PRIMARY KEY COMMENT '商品編號',
    barcode VARCHAR(128) NOT NULL COMMENT '商品條碼',
    name VARCHAR(128) NOT NULL COMMENT '商品名稱',
    category VARCHAR(128) NOT NULL COMMENT '商品類別',
    unit VARCHAR(128) NOT NULL COMMENT '計量單位',
    storage_type VARCHAR(32) NOT NULL CHECK (storage_type IN ('AMBIENT', 'CHILLED', 'FROZEN')) COMMENT '保存方式（常溫／冷藏／冷凍）',
    shelf_life_days INTEGER NOT NULL COMMENT '保存天數',
    selling_price DECIMAL(12,2) NOT NULL COMMENT '商品售價',
    is_active TINYINT(1) NOT NULL COMMENT '是否販售'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='商品基本資料表';

-- [PRODUCTION] suppliers (供應商資料表)
CREATE TABLE IF NOT EXISTS suppliers (
    id VARCHAR(64) PRIMARY KEY COMMENT '供應商編號',
    name VARCHAR(128) NOT NULL COMMENT '供應商名稱',
    tax_id VARCHAR(64) NOT NULL COMMENT '統一編號',
    contact_name VARCHAR(128) NOT NULL COMMENT '聯絡人',
    phone VARCHAR(128) NOT NULL COMMENT '聯絡電話',
    address TEXT NOT NULL COMMENT '供應商地址',
    payment_terms DECIMAL(12,2) NOT NULL COMMENT '付款條件',
    supplier_status VARCHAR(32) NOT NULL CHECK (supplier_status IN ('ACTIVE', 'SUSPENDED', 'TERMINATED')) COMMENT '合作狀態'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='供應商資料表';

-- [PRODUCTION] product_batches (商品批號資料表)
CREATE TABLE IF NOT EXISTS product_batches (
    id VARCHAR(64) PRIMARY KEY COMMENT '批號',
    product_id VARCHAR(64) NOT NULL COMMENT '商品編號',
    supplier_id VARCHAR(64) NOT NULL COMMENT '供應商編號',
    batch_number VARCHAR(128) NOT NULL COMMENT '供應商批次號碼',
    manufacture_date DATE COMMENT '製造日期',
    expiry_date DATE COMMENT '有效期限',
    unit_cost DECIMAL(12,2) NOT NULL COMMENT '批次單位成本',
    CONSTRAINT fk_product_batches_product_id FOREIGN KEY (product_id) REFERENCES products(id),
    CONSTRAINT fk_product_batches_supplier_id FOREIGN KEY (supplier_id) REFERENCES suppliers(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='商品批號資料表';
CREATE INDEX idx_product_batches_product_id ON product_batches (product_id);
CREATE INDEX idx_product_batches_supplier_id ON product_batches (supplier_id);

-- [MARKETING] promotions (促銷活動表)
CREATE TABLE IF NOT EXISTS promotions (
    id VARCHAR(64) PRIMARY KEY COMMENT '活動編號',
    name VARCHAR(128) NOT NULL COMMENT '活動名稱',
    promo_type VARCHAR(32) NOT NULL CHECK (promo_type IN ('DISCOUNT_RATE', 'BOGO', 'POINTS_MULTIPLIER')) COMMENT '促銷類型',
    discount_value DECIMAL(6,4) NOT NULL COMMENT '折扣數值',
    target_condition TEXT COMMENT '觸發條件',
    start_date DATETIME NOT NULL COMMENT '活動開始時間',
    end_date DATETIME NOT NULL COMMENT '活動結束時間',
    is_active TINYINT(1) NOT NULL COMMENT '是否啟用'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='促銷活動表';

-- [MARKETING] sales_orders (銷售訂單主表)
CREATE TABLE IF NOT EXISTS sales_orders (
    id VARCHAR(64) PRIMARY KEY COMMENT '訂單編號',
    store_id VARCHAR(64) NOT NULL COMMENT '門市編號', -- External ref: stores.id
    channel VARCHAR(32) NOT NULL CHECK (channel IN ('POS_STORE', 'PX_GO_DELIVERY')) COMMENT '銷售通路',
    member_id VARCHAR(64) COMMENT '會員編號', -- External ref: members.id
    subtotal_amount DECIMAL(12,2) NOT NULL COMMENT '原價小計',
    discount_amount DECIMAL(12,2) NOT NULL COMMENT '促銷折讓金額',
    final_amount DECIMAL(12,2) NOT NULL COMMENT '實收總金額',
    earned_points INTEGER NOT NULL COMMENT '本單贈送福利點數',
    created_at DATETIME NOT NULL COMMENT '結帳時間'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='銷售訂單主表';
CREATE INDEX idx_sales_orders_store_id ON sales_orders (store_id);
CREATE INDEX idx_sales_orders_member_id ON sales_orders (member_id);

-- [MARKETING] sales_order_items (銷售訂單明細表)
CREATE TABLE IF NOT EXISTS sales_order_items (
    id VARCHAR(64) PRIMARY KEY COMMENT '明細編號',
    order_id VARCHAR(64) NOT NULL COMMENT '訂單編號',
    product_id VARCHAR(64) NOT NULL COMMENT '商品編號',
    batch_id VARCHAR(64) NOT NULL COMMENT '批號',
    quantity INTEGER NOT NULL COMMENT '購買數量',
    unit_price DECIMAL(12,2) NOT NULL COMMENT '成交單價',
    applied_promo_id VARCHAR(64) COMMENT '套用促銷活動編號',
    CONSTRAINT fk_sales_order_items_order_id FOREIGN KEY (order_id) REFERENCES sales_orders(id),
    CONSTRAINT fk_sales_order_items_product_id FOREIGN KEY (product_id) REFERENCES products(id),
    CONSTRAINT fk_sales_order_items_batch_id FOREIGN KEY (batch_id) REFERENCES product_batches(id),
    CONSTRAINT fk_sales_order_items_applied_promo_id FOREIGN KEY (applied_promo_id) REFERENCES promotions(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='銷售訂單明細表';
CREATE INDEX idx_sales_order_items_order_id ON sales_order_items (order_id);
CREATE INDEX idx_sales_order_items_product_id ON sales_order_items (product_id);
CREATE INDEX idx_sales_order_items_batch_id ON sales_order_items (batch_id);
CREATE INDEX idx_sales_order_items_applied_promo_id ON sales_order_items (applied_promo_id);

-- [MARKETING] scrap_records (商品報廢單)
CREATE TABLE IF NOT EXISTS scrap_records (
    id VARCHAR(64) PRIMARY KEY COMMENT '報廢單號',
    store_id VARCHAR(64) NOT NULL COMMENT '門市編號', -- External ref: stores.id
    product_id VARCHAR(64) NOT NULL COMMENT '商品編號',
    batch_id VARCHAR(64) NOT NULL COMMENT '批號',
    scrap_qty INTEGER NOT NULL COMMENT '報廢數量',
    cost_loss DECIMAL(12,2) NOT NULL COMMENT '報廢成本損失',
    reason TEXT NOT NULL COMMENT '報廢原因',
    created_at DATETIME NOT NULL COMMENT '報廢時間',
    CONSTRAINT fk_scrap_records_product_id FOREIGN KEY (product_id) REFERENCES products(id),
    CONSTRAINT fk_scrap_records_batch_id FOREIGN KEY (batch_id) REFERENCES product_batches(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='商品報廢單';
CREATE INDEX idx_scrap_records_store_id ON scrap_records (store_id);
CREATE INDEX idx_scrap_records_product_id ON scrap_records (product_id);
CREATE INDEX idx_scrap_records_batch_id ON scrap_records (batch_id);

-- [HR] work_schedules (員工排班表)
CREATE TABLE IF NOT EXISTS work_schedules (
    id VARCHAR(64) PRIMARY KEY COMMENT '排班編號',
    employee_id VARCHAR(64) NOT NULL COMMENT '員工編號',
    store_id VARCHAR(64) NOT NULL COMMENT '當日排班門市', -- External ref: stores.id
    work_date DATE NOT NULL COMMENT '排班日期',
    shift_type VARCHAR(32) NOT NULL CHECK (shift_type IN ('MORNING', 'EVENING')) COMMENT '班別（早班／晚班）',
    start_time TIME NOT NULL COMMENT '預計上班時間',
    end_time TIME NOT NULL COMMENT '預計下班時間',
    department VARCHAR(128) NOT NULL COMMENT '排班部門',
    CONSTRAINT fk_work_schedules_employee_id FOREIGN KEY (employee_id) REFERENCES employees(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='員工排班表';
CREATE INDEX idx_work_schedules_employee_id ON work_schedules (employee_id);
CREATE INDEX idx_work_schedules_store_id ON work_schedules (store_id);

-- [HR] attendance_records (出勤紀錄表)
CREATE TABLE IF NOT EXISTS attendance_records (
    id VARCHAR(64) PRIMARY KEY COMMENT '出勤編號',
    employee_id VARCHAR(64) NOT NULL COMMENT '員工編號',
    schedule_id VARCHAR(64) NOT NULL COMMENT '排班編號',
    clock_in DATETIME COMMENT '實際上班時間',
    clock_out DATETIME COMMENT '實際下班時間',
    actual_work_hours DECIMAL(6,2) NOT NULL COMMENT '實際工作時數',
    overtime_hours DECIMAL(6,2) NOT NULL COMMENT '加班時數',
    attendance_status VARCHAR(32) NOT NULL CHECK (attendance_status IN ('NORMAL', 'LATE', 'EARLY_LEAVE', 'ABSENT', 'LEAVE')) COMMENT '出勤狀態',
    CONSTRAINT fk_attendance_records_employee_id FOREIGN KEY (employee_id) REFERENCES employees(id),
    CONSTRAINT fk_attendance_records_schedule_id FOREIGN KEY (schedule_id) REFERENCES work_schedules(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='出勤紀錄表';
CREATE INDEX idx_attendance_records_employee_id ON attendance_records (employee_id);
CREATE INDEX idx_attendance_records_schedule_id ON attendance_records (schedule_id);

-- [HR] support_records (支援紀錄表)
CREATE TABLE IF NOT EXISTS support_records (
    id VARCHAR(64) PRIMARY KEY COMMENT '支援編號',
    employee_id VARCHAR(64) NOT NULL COMMENT '支援員工編號',
    original_store_id VARCHAR(64) NOT NULL COMMENT '原門市', -- External ref: stores.id
    support_store_id VARCHAR(64) NOT NULL COMMENT '支援門市', -- External ref: stores.id
    original_department VARCHAR(128) NOT NULL COMMENT '原部門',
    support_department VARCHAR(128) NOT NULL COMMENT '支援部門',
    support_date DATE NOT NULL COMMENT '支援日期',
    start_time TIME NOT NULL COMMENT '支援開始時間',
    end_time TIME NOT NULL COMMENT '支援結束時間',
    support_hours DECIMAL(6,2) NOT NULL COMMENT '支援時數',
    support_status VARCHAR(32) NOT NULL CHECK (support_status IN ('PENDING', 'APPROVED', 'COMPLETED', 'CANCELLED')) COMMENT '支援狀態',
    CONSTRAINT fk_support_records_employee_id FOREIGN KEY (employee_id) REFERENCES employees(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='支援紀錄表';
CREATE INDEX idx_support_records_employee_id ON support_records (employee_id);
CREATE INDEX idx_support_records_original_store_id ON support_records (original_store_id);
CREATE INDEX idx_support_records_support_store_id ON support_records (support_store_id);

-- [HR] salary_records (薪資紀錄表)
CREATE TABLE IF NOT EXISTS salary_records (
    id VARCHAR(64) PRIMARY KEY COMMENT '薪資編號',
    employee_id VARCHAR(64) NOT NULL COMMENT '員工編號',
    store_id VARCHAR(64) NOT NULL COMMENT '薪資歸屬門市', -- External ref: stores.id
    salary_year INTEGER NOT NULL COMMENT '薪資年度',
    salary_month INTEGER NOT NULL COMMENT '薪資月份',
    base_salary DECIMAL(12,2) COMMENT '正職底薪',
    hourly_rate DECIMAL(12,2) COMMENT 'PT 時薪',
    total_work_hours DECIMAL(6,2) NOT NULL COMMENT '實際計薪工時',
    overtime_hours DECIMAL(6,2) NOT NULL COMMENT '加班時數',
    overtime_pay DECIMAL(12,2) NOT NULL COMMENT '加班費',
    attendance_bonus DECIMAL(12,2) NOT NULL COMMENT '全勤獎金',
    other_allowance DECIMAL(12,2) NOT NULL COMMENT '其他津貼',
    total_deduction DECIMAL(12,2) NOT NULL COMMENT '扣款',
    net_salary DECIMAL(12,2) NOT NULL COMMENT '實際應發薪資',
    payment_status VARCHAR(32) NOT NULL CHECK (payment_status IN ('DRAFT', 'CONFIRMED', 'PAID')) COMMENT '薪資狀態',
    CONSTRAINT fk_salary_records_employee_id FOREIGN KEY (employee_id) REFERENCES employees(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='薪資紀錄表';
CREATE INDEX idx_salary_records_employee_id ON salary_records (employee_id);
CREATE INDEX idx_salary_records_store_id ON salary_records (store_id);

-- [PRODUCTION] purchase_orders (採購訂單主表)
CREATE TABLE IF NOT EXISTS purchase_orders (
    id VARCHAR(64) PRIMARY KEY COMMENT '採購單號',
    supplier_id VARCHAR(64) NOT NULL COMMENT '供應商編號',
    store_id VARCHAR(64) NOT NULL COMMENT '收貨門市編號', -- External ref: stores.id
    employee_id VARCHAR(64) NOT NULL COMMENT '採購經辦員工編號',
    order_date DATE NOT NULL COMMENT '訂購日期',
    expected_delivery_date DATE NOT NULL COMMENT '預計到貨日期',
    total_amount DECIMAL(12,2) NOT NULL COMMENT '採購總金額',
    order_status VARCHAR(32) NOT NULL CHECK (order_status IN ('DRAFT', 'SUBMITTED', 'APPROVED', 'PARTIALLY_RECEIVED', 'RECEIVED', 'CANCELLED')) COMMENT '採購狀態',
    CONSTRAINT fk_purchase_orders_supplier_id FOREIGN KEY (supplier_id) REFERENCES suppliers(id),
    CONSTRAINT fk_purchase_orders_employee_id FOREIGN KEY (employee_id) REFERENCES employees(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='採購訂單主表';
CREATE INDEX idx_purchase_orders_supplier_id ON purchase_orders (supplier_id);
CREATE INDEX idx_purchase_orders_store_id ON purchase_orders (store_id);
CREATE INDEX idx_purchase_orders_employee_id ON purchase_orders (employee_id);

-- [PRODUCTION] purchase_order_items (採購訂單明細表)
CREATE TABLE IF NOT EXISTS purchase_order_items (
    id VARCHAR(64) PRIMARY KEY COMMENT '採購明細編號',
    purchase_order_id VARCHAR(64) NOT NULL COMMENT '採購單號',
    product_id VARCHAR(64) NOT NULL COMMENT '商品編號',
    ordered_qty INTEGER NOT NULL COMMENT '訂購數量',
    unit_cost DECIMAL(12,2) NOT NULL COMMENT '採購單價',
    subtotal_amount DECIMAL(12,2) NOT NULL COMMENT '明細小計',
    CONSTRAINT fk_purchase_order_items_purchase_order_id FOREIGN KEY (purchase_order_id) REFERENCES purchase_orders(id),
    CONSTRAINT fk_purchase_order_items_product_id FOREIGN KEY (product_id) REFERENCES products(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='採購訂單明細表';
CREATE INDEX idx_purchase_order_items_purchase_order_id ON purchase_order_items (purchase_order_id);
CREATE INDEX idx_purchase_order_items_product_id ON purchase_order_items (product_id);

-- [PRODUCTION] receiving_records (進貨驗收紀錄表)
CREATE TABLE IF NOT EXISTS receiving_records (
    id VARCHAR(64) PRIMARY KEY COMMENT '驗收紀錄編號',
    purchase_order_item_id VARCHAR(64) NOT NULL COMMENT '採購明細編號',
    batch_id VARCHAR(64) NOT NULL COMMENT '批號',
    employee_id VARCHAR(64) NOT NULL COMMENT '驗收員工編號',
    received_at DATETIME NOT NULL COMMENT '實際到貨時間',
    received_qty INTEGER NOT NULL COMMENT '到貨數量',
    accepted_qty INTEGER NOT NULL COMMENT '驗收合格數量',
    rejected_qty INTEGER NOT NULL COMMENT '驗收不合格數量',
    inspection_status VARCHAR(32) NOT NULL CHECK (inspection_status IN ('PASSED', 'PARTIAL_PASS', 'REJECTED')) COMMENT '驗收狀態',
    rejection_reason TEXT COMMENT '不合格原因',
    CONSTRAINT fk_receiving_records_purchase_order_item_id FOREIGN KEY (purchase_order_item_id) REFERENCES purchase_order_items(id),
    CONSTRAINT fk_receiving_records_batch_id FOREIGN KEY (batch_id) REFERENCES product_batches(id),
    CONSTRAINT fk_receiving_records_employee_id FOREIGN KEY (employee_id) REFERENCES employees(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='進貨驗收紀錄表';
CREATE INDEX idx_receiving_records_purchase_order_item_id ON receiving_records (purchase_order_item_id);
CREATE INDEX idx_receiving_records_batch_id ON receiving_records (batch_id);
CREATE INDEX idx_receiving_records_employee_id ON receiving_records (employee_id);

-- [PRODUCTION] inventory (門市庫存資料表)
CREATE TABLE IF NOT EXISTS inventory (
    id VARCHAR(64) PRIMARY KEY COMMENT '庫存編號',
    store_id VARCHAR(64) NOT NULL COMMENT '門市編號', -- External ref: stores.id
    batch_id VARCHAR(64) NOT NULL COMMENT '批號',
    storage_location VARCHAR(32) NOT NULL CHECK (storage_location IN ('WAREHOUSE', 'SALES_FLOOR')) COMMENT '存放位置（倉庫／賣場）',
    quantity INTEGER NOT NULL COMMENT '現有庫存數量',
    updated_at DATETIME NOT NULL COMMENT '最後更新時間',
    CONSTRAINT fk_inventory_batch_id FOREIGN KEY (batch_id) REFERENCES product_batches(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='門市庫存資料表';
CREATE INDEX idx_inventory_store_id ON inventory (store_id);
CREATE INDEX idx_inventory_batch_id ON inventory (batch_id);

-- [PRODUCTION] replenishment_records (門市補貨紀錄表)
CREATE TABLE IF NOT EXISTS replenishment_records (
    id VARCHAR(64) PRIMARY KEY COMMENT '補貨紀錄編號',
    store_id VARCHAR(64) NOT NULL COMMENT '門市編號', -- External ref: stores.id
    batch_id VARCHAR(64) NOT NULL COMMENT '批號',
    employee_id VARCHAR(64) NOT NULL COMMENT '補貨員工編號',
    source_location VARCHAR(32) NOT NULL CHECK (source_location IN ('WAREHOUSE', 'SALES_FLOOR')) COMMENT '來源位置（倉庫）',
    destination_location VARCHAR(32) NOT NULL CHECK (destination_location IN ('SALES_FLOOR', 'WAREHOUSE')) COMMENT '補貨位置（賣場）',
    replenishment_qty INTEGER NOT NULL COMMENT '補貨數量',
    replenished_at DATETIME NOT NULL COMMENT '補貨時間',
    CONSTRAINT fk_replenishment_records_batch_id FOREIGN KEY (batch_id) REFERENCES product_batches(id),
    CONSTRAINT fk_replenishment_records_employee_id FOREIGN KEY (employee_id) REFERENCES employees(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='門市補貨紀錄表';
CREATE INDEX idx_replenishment_records_store_id ON replenishment_records (store_id);
CREATE INDEX idx_replenishment_records_batch_id ON replenishment_records (batch_id);
CREATE INDEX idx_replenishment_records_employee_id ON replenishment_records (employee_id);

-- [PRODUCTION] stock_counts (庫存盤點主表)
CREATE TABLE IF NOT EXISTS stock_counts (
    id VARCHAR(64) PRIMARY KEY COMMENT '盤點單號',
    store_id VARCHAR(64) NOT NULL COMMENT '門市編號', -- External ref: stores.id
    employee_id VARCHAR(64) NOT NULL COMMENT '盤點負責員工編號',
    count_date DATE NOT NULL COMMENT '盤點日期',
    count_status VARCHAR(32) NOT NULL CHECK (count_status IN ('IN_PROGRESS', 'PENDING_APPROVAL', 'APPROVED', 'CANCELLED')) COMMENT '盤點狀態',
    approved_by VARCHAR(64) COMMENT '覆核員工編號',
    approved_at DATETIME COMMENT '覆核時間',
    CONSTRAINT fk_stock_counts_employee_id FOREIGN KEY (employee_id) REFERENCES employees(id),
    CONSTRAINT fk_stock_counts_approved_by FOREIGN KEY (approved_by) REFERENCES employees(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='庫存盤點主表';
CREATE INDEX idx_stock_counts_store_id ON stock_counts (store_id);
CREATE INDEX idx_stock_counts_employee_id ON stock_counts (employee_id);
CREATE INDEX idx_stock_counts_approved_by ON stock_counts (approved_by);

-- [PRODUCTION] stock_count_items (庫存盤點明細表)
CREATE TABLE IF NOT EXISTS stock_count_items (
    id VARCHAR(64) PRIMARY KEY COMMENT '盤點明細編號',
    stock_count_id VARCHAR(64) NOT NULL COMMENT '盤點單號',
    inventory_id VARCHAR(64) NOT NULL COMMENT '庫存編號',
    book_qty INTEGER NOT NULL COMMENT '帳面庫存數量',
    actual_qty INTEGER NOT NULL COMMENT '實際盤點數量',
    difference_qty INTEGER NOT NULL COMMENT '盤盈虧數量（實際減帳面）',
    difference_reason DECIMAL(12,2) COMMENT '盤盈虧原因',
    CONSTRAINT fk_stock_count_items_stock_count_id FOREIGN KEY (stock_count_id) REFERENCES stock_counts(id),
    CONSTRAINT fk_stock_count_items_inventory_id FOREIGN KEY (inventory_id) REFERENCES inventory(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='庫存盤點明細表';
CREATE INDEX idx_stock_count_items_stock_count_id ON stock_count_items (stock_count_id);
CREATE INDEX idx_stock_count_items_inventory_id ON stock_count_items (inventory_id);

-- [FINANCE] chart_of_accounts (會計科目表)
CREATE TABLE IF NOT EXISTS chart_of_accounts (
    id VARCHAR(64) PRIMARY KEY COMMENT '科目編號',
    account_code VARCHAR(128) NOT NULL COMMENT '科目代碼',
    account_name VARCHAR(128) NOT NULL COMMENT '科目名稱',
    account_type VARCHAR(32) NOT NULL CHECK (account_type IN ('ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE')) COMMENT '科目類型（資產／負債／權益／收入／費用）',
    parent_account_id VARCHAR(64) COMMENT '上層科目編號',
    normal_balance VARCHAR(32) NOT NULL CHECK (normal_balance IN ('DEBIT', 'CREDIT')) COMMENT '正常餘額方向（借方／貸方）',
    is_active TINYINT(1) NOT NULL COMMENT '是否啟用',
    CONSTRAINT fk_chart_of_accounts_parent_account_id FOREIGN KEY (parent_account_id) REFERENCES chart_of_accounts(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='會計科目表';
CREATE INDEX idx_chart_of_accounts_parent_account_id ON chart_of_accounts (parent_account_id);

-- [FINANCE] accounting_periods (會計期間表)
CREATE TABLE IF NOT EXISTS accounting_periods (
    id VARCHAR(64) PRIMARY KEY COMMENT '會計期間編號',
    period_year INTEGER NOT NULL COMMENT '會計年度',
    period_month INTEGER NOT NULL COMMENT '會計月份',
    start_date DATE NOT NULL COMMENT '期間開始日期',
    end_date DATE NOT NULL COMMENT '期間結束日期',
    period_status VARCHAR(32) NOT NULL CHECK (period_status IN ('OPEN', 'CLOSED')) COMMENT '期間狀態（未關帳／已關帳）',
    closed_by VARCHAR(64) COMMENT '關帳員工編號',
    closed_at DATETIME COMMENT '關帳時間',
    CONSTRAINT fk_accounting_periods_closed_by FOREIGN KEY (closed_by) REFERENCES employees(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='會計期間表';
CREATE INDEX idx_accounting_periods_closed_by ON accounting_periods (closed_by);

-- [FINANCE] journal_entries (會計傳票主表)
CREATE TABLE IF NOT EXISTS journal_entries (
    id VARCHAR(64) PRIMARY KEY COMMENT '傳票編號',
    voucher_no VARCHAR(128) NOT NULL COMMENT '傳票號碼',
    voucher_date DATE NOT NULL COMMENT '傳票日期',
    accounting_period_id VARCHAR(64) NOT NULL COMMENT '會計期間編號',
    store_id VARCHAR(64) COMMENT '所屬門市編號（可空，代表總公司）', -- External ref: stores.id
    source_type VARCHAR(32) NOT NULL CHECK (source_type IN ('SALES', 'SCRAP', 'PURCHASE', 'PAYROLL', 'EXPENSE', 'DAILY_CLOSING', 'STOCK_COUNT', 'MANUAL')) COMMENT '來源資料類型（銷售／採購／薪資／費用等）',
    source_id VARCHAR(64) COMMENT '來源資料編號',
    description TEXT NOT NULL COMMENT '傳票摘要',
    created_by VARCHAR(64) NOT NULL COMMENT '建立員工編號',
    approved_by VARCHAR(64) COMMENT '覆核員工編號',
    approved_at DATETIME COMMENT '覆核時間',
    posting_status VARCHAR(32) NOT NULL CHECK (posting_status IN ('DRAFT', 'APPROVED', 'POSTED', 'VOID')) COMMENT '過帳狀態（草稿／已覆核／已過帳／作廢）',
    posted_at DATETIME COMMENT '過帳時間',
    CONSTRAINT fk_journal_entries_accounting_period_id FOREIGN KEY (accounting_period_id) REFERENCES accounting_periods(id),
    CONSTRAINT fk_journal_entries_created_by FOREIGN KEY (created_by) REFERENCES employees(id),
    CONSTRAINT fk_journal_entries_approved_by FOREIGN KEY (approved_by) REFERENCES employees(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='會計傳票主表';
CREATE INDEX idx_journal_entries_accounting_period_id ON journal_entries (accounting_period_id);
CREATE INDEX idx_journal_entries_store_id ON journal_entries (store_id);
CREATE INDEX idx_journal_entries_created_by ON journal_entries (created_by);
CREATE INDEX idx_journal_entries_approved_by ON journal_entries (approved_by);

-- [FINANCE] journal_entry_lines (會計分錄明細表)
CREATE TABLE IF NOT EXISTS journal_entry_lines (
    id VARCHAR(64) PRIMARY KEY COMMENT '分錄明細編號',
    journal_entry_id VARCHAR(64) NOT NULL COMMENT '傳票編號',
    account_id VARCHAR(64) NOT NULL COMMENT '會計科目編號',
    debit_amount DECIMAL(12,2) NOT NULL COMMENT '借方金額',
    credit_amount DECIMAL(12,2) NOT NULL COMMENT '貸方金額',
    line_description TEXT NOT NULL COMMENT '分錄說明',
    CONSTRAINT fk_journal_entry_lines_journal_entry_id FOREIGN KEY (journal_entry_id) REFERENCES journal_entries(id),
    CONSTRAINT fk_journal_entry_lines_account_id FOREIGN KEY (account_id) REFERENCES chart_of_accounts(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='會計分錄明細表';
CREATE INDEX idx_journal_entry_lines_journal_entry_id ON journal_entry_lines (journal_entry_id);
CREATE INDEX idx_journal_entry_lines_account_id ON journal_entry_lines (account_id);

-- [FINANCE] sales_payments (銷售收款紀錄表)
CREATE TABLE IF NOT EXISTS sales_payments (
    id VARCHAR(64) PRIMARY KEY COMMENT '收款紀錄編號',
    order_id VARCHAR(64) NOT NULL COMMENT '銷售訂單編號',
    payment_method VARCHAR(32) NOT NULL CHECK (payment_method IN ('CASH', 'CREDIT_CARD', 'PX_PAY', 'E_PAYMENT')) COMMENT '收款方式（現金／刷卡／電子支付等）',
    transaction_type VARCHAR(32) NOT NULL CHECK (transaction_type IN ('PAYMENT', 'REFUND')) COMMENT '交易類型（收款／退款）',
    amount DECIMAL(12,2) NOT NULL COMMENT '交易金額',
    payment_status VARCHAR(32) NOT NULL CHECK (payment_status IN ('SUCCESS', 'FAILED', 'VOID')) COMMENT '收款狀態（成功／失敗／作廢）',
    transaction_reference VARCHAR(128) COMMENT '支付平台或刷卡交易序號',
    paid_at DATETIME NOT NULL COMMENT '收款時間',
    CONSTRAINT fk_sales_payments_order_id FOREIGN KEY (order_id) REFERENCES sales_orders(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='銷售收款紀錄表';
CREATE INDEX idx_sales_payments_order_id ON sales_payments (order_id);

-- [FINANCE] store_daily_closings (門市日結表)
CREATE TABLE IF NOT EXISTS store_daily_closings (
    id VARCHAR(64) PRIMARY KEY COMMENT '日結編號',
    store_id VARCHAR(64) NOT NULL COMMENT '門市編號', -- External ref: stores.id
    business_date DATE NOT NULL COMMENT '營業日期',
    opening_cash_amount DECIMAL(12,2) NOT NULL COMMENT '期初備用金',
    system_cash_amount DECIMAL(12,2) NOT NULL COMMENT '系統應有現金',
    counted_cash_amount DECIMAL(12,2) NOT NULL COMMENT '實際清點現金',
    cash_difference DECIMAL(12,2) NOT NULL COMMENT '現金短溢額（實際減系統應有）',
    system_card_amount DECIMAL(12,2) NOT NULL COMMENT '系統刷卡金額',
    actual_card_amount DECIMAL(12,2) NOT NULL COMMENT '刷卡機結帳金額',
    system_e_payment_amount DECIMAL(12,2) NOT NULL COMMENT '系統電子支付金額',
    actual_e_payment_amount DECIMAL(12,2) NOT NULL COMMENT '電子支付對帳金額',
    closing_status VARCHAR(32) NOT NULL CHECK (closing_status IN ('OPEN', 'PENDING_REVIEW', 'CLOSED')) COMMENT '日結狀態（未結帳／已結帳／待覆核）',
    closed_by VARCHAR(64) NOT NULL COMMENT '結帳員工編號',
    reviewed_by VARCHAR(64) COMMENT '覆核員工編號',
    closed_at DATETIME COMMENT '結帳時間',
    CONSTRAINT fk_store_daily_closings_closed_by FOREIGN KEY (closed_by) REFERENCES employees(id),
    CONSTRAINT fk_store_daily_closings_reviewed_by FOREIGN KEY (reviewed_by) REFERENCES employees(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='門市日結表';
CREATE INDEX idx_store_daily_closings_store_id ON store_daily_closings (store_id);
CREATE INDEX idx_store_daily_closings_closed_by ON store_daily_closings (closed_by);
CREATE INDEX idx_store_daily_closings_reviewed_by ON store_daily_closings (reviewed_by);

-- [FINANCE] expense_records (營業費用紀錄表)
CREATE TABLE IF NOT EXISTS expense_records (
    id VARCHAR(64) PRIMARY KEY COMMENT '費用紀錄編號',
    store_id VARCHAR(64) COMMENT '費用歸屬門市編號（可空，代表總公司）', -- External ref: stores.id
    submitted_by VARCHAR(64) NOT NULL COMMENT '申請員工編號',
    expense_date DATE NOT NULL COMMENT '費用發生日',
    expense_category VARCHAR(128) NOT NULL COMMENT '費用類別',
    description TEXT NOT NULL COMMENT '費用說明',
    amount DECIMAL(12,2) NOT NULL COMMENT '費用金額',
    payment_method VARCHAR(32) NOT NULL CHECK (payment_method IN ('CASH', 'BANK_TRANSFER', 'CREDIT_CARD', 'PETTY_CASH')) COMMENT '付款方式（現金／轉帳／信用卡等）',
    receipt_number VARCHAR(128) COMMENT '發票或收據號碼',
    expense_status VARCHAR(32) NOT NULL CHECK (expense_status IN ('PENDING', 'APPROVED', 'REJECTED', 'PAID')) COMMENT '費用狀態（待審／核准／退回／已付款）',
    approved_by VARCHAR(64) COMMENT '核准員工編號',
    paid_at DATETIME COMMENT '實際付款時間',
    CONSTRAINT fk_expense_records_submitted_by FOREIGN KEY (submitted_by) REFERENCES employees(id),
    CONSTRAINT fk_expense_records_approved_by FOREIGN KEY (approved_by) REFERENCES employees(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='營業費用紀錄表';
CREATE INDEX idx_expense_records_store_id ON expense_records (store_id);
CREATE INDEX idx_expense_records_submitted_by ON expense_records (submitted_by);
CREATE INDEX idx_expense_records_approved_by ON expense_records (approved_by);

-- [FINANCE] accounts_payable (應付帳款主表)
CREATE TABLE IF NOT EXISTS accounts_payable (
    id VARCHAR(64) PRIMARY KEY COMMENT '應付帳款編號',
    supplier_id VARCHAR(64) NOT NULL COMMENT '供應商編號',
    purchase_order_id VARCHAR(64) COMMENT '採購訂單編號（可空）',
    invoice_number VARCHAR(128) NOT NULL COMMENT '供應商發票號碼',
    invoice_date DATE NOT NULL COMMENT '發票日期',
    due_date DATE NOT NULL COMMENT '付款到期日',
    invoice_amount DECIMAL(12,2) NOT NULL COMMENT '應付金額',
    payable_status VARCHAR(32) NOT NULL CHECK (payable_status IN ('UNPAID', 'PARTIALLY_PAID', 'PAID', 'OVERDUE', 'VOID')) COMMENT '付款狀態（未付款／部分付款／已付款／逾期／作廢）',
    created_at DATETIME NOT NULL COMMENT '建檔時間',
    CONSTRAINT fk_accounts_payable_supplier_id FOREIGN KEY (supplier_id) REFERENCES suppliers(id),
    CONSTRAINT fk_accounts_payable_purchase_order_id FOREIGN KEY (purchase_order_id) REFERENCES purchase_orders(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='應付帳款主表';
CREATE INDEX idx_accounts_payable_supplier_id ON accounts_payable (supplier_id);
CREATE INDEX idx_accounts_payable_purchase_order_id ON accounts_payable (purchase_order_id);

-- [FINANCE] accounts_payable_payments (應付帳款付款紀錄表)
CREATE TABLE IF NOT EXISTS accounts_payable_payments (
    id VARCHAR(64) PRIMARY KEY COMMENT '付款紀錄編號',
    payable_id VARCHAR(64) NOT NULL COMMENT '應付帳款編號',
    paid_by VARCHAR(64) NOT NULL COMMENT '付款經辦員工編號',
    payment_date DATE NOT NULL COMMENT '付款日期',
    payment_method VARCHAR(32) NOT NULL CHECK (payment_method IN ('BANK_TRANSFER', 'CHECK', 'CASH')) COMMENT '付款方式（轉帳／支票等）',
    paid_amount DECIMAL(12,2) NOT NULL COMMENT '本次付款金額',
    transaction_reference VARCHAR(128) COMMENT '銀行交易或支票號碼',
    CONSTRAINT fk_accounts_payable_payments_payable_id FOREIGN KEY (payable_id) REFERENCES accounts_payable(id),
    CONSTRAINT fk_accounts_payable_payments_paid_by FOREIGN KEY (paid_by) REFERENCES employees(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='應付帳款付款紀錄表';
CREATE INDEX idx_accounts_payable_payments_payable_id ON accounts_payable_payments (payable_id);
CREATE INDEX idx_accounts_payable_payments_paid_by ON accounts_payable_payments (paid_by);

-- [FINANCE] payroll_payments (薪資付款紀錄表)
CREATE TABLE IF NOT EXISTS payroll_payments (
    id VARCHAR(64) PRIMARY KEY COMMENT '薪資付款編號',
    salary_record_id VARCHAR(64) NOT NULL COMMENT '薪資紀錄編號',
    paid_amount DECIMAL(12,2) NOT NULL COMMENT '本次支付金額',
    payment_method VARCHAR(32) NOT NULL CHECK (payment_method IN ('BANK_TRANSFER', 'CASH')) COMMENT '付款方式（轉帳／現金等）',
    transaction_reference VARCHAR(128) COMMENT '銀行交易序號',
    paid_at DATETIME NOT NULL COMMENT '實際付款時間',
    CONSTRAINT fk_payroll_payments_salary_record_id FOREIGN KEY (salary_record_id) REFERENCES salary_records(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='薪資付款紀錄表';
CREATE INDEX idx_payroll_payments_salary_record_id ON payroll_payments (salary_record_id);
