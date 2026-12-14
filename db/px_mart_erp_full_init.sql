-- =============================================================================
-- 全聯（PX Mart）ERP 官方 29 表 MySQL 8.0+ 單檔一鍵建庫與匯入腳本
-- 直接於 phpMyAdmin / MySQL Workbench / DBeaver / Docker 匯入此單一檔案即可完成
-- 預設資料庫名稱: px_mart_erp (utf8mb4_unicode_ci)
-- =============================================================================

CREATE DATABASE IF NOT EXISTS `px_mart_erp`
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE `px_mart_erp`;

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
    payment_terms VARCHAR(128) NOT NULL COMMENT '付款條件',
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
    difference_reason TEXT COMMENT '盤盈虧原因',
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


-- =============================================================================
-- 台北大安店 (STORE-TPE-001) 完整測試種子資料
-- =============================================================================

-- PX Mart ERP Full 29-Table MySQL Seed Data (2026-12-09)
-- Dialect: MySQL 8.0+ | Strictly validated against PX Mart ERP 29-table Schema (v2.0.0)
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- Table: employees (4 rows)
INSERT INTO `employees` (`id`, `store_id`, `name`, `employee_type`, `department`, `phone`, `hire_date`, `employment_status`, `skills`) VALUES ('EMP-001', 'STORE-TPE-001', '陳志明', 'FULL_TIME', '門市管理', '0912-345-678', '2022-03-01', 'ACTIVE', '店長授權,POS覆核,盤點核准,日結覆核');
INSERT INTO `employees` (`id`, `store_id`, `name`, `employee_type`, `department`, `phone`, `hire_date`, `employment_status`, `skills`) VALUES ('EMP-002', 'STORE-TPE-001', '林雅婷', 'FULL_TIME', '生鮮部', '0922-111-222', '2023-07-15', 'ACTIVE', '生鮮驗收,惜食光貼標,冷鏈管理');
INSERT INTO `employees` (`id`, `store_id`, `name`, `employee_type`, `department`, `phone`, `hire_date`, `employment_status`, `skills`) VALUES ('EMP-003', 'STORE-TPE-001', '王小明', 'PART_TIME', '收銀課', '0933-444-555', '2025-09-01', 'ACTIVE', 'POS收銀,小時達揀貨,賣場補貨');
INSERT INTO `employees` (`id`, `store_id`, `name`, `employee_type`, `department`, `phone`, `hire_date`, `employment_status`, `skills`) VALUES ('EMP-004', 'STORE-HQ-000', '張美玲', 'FULL_TIME', '財務部', '0955-888-999', '2021-05-10', 'ACTIVE', '總帳過帳,應付帳款,薪資撥款,關帳覆核');

-- Table: products (8 rows)
INSERT INTO `products` (`id`, `barcode`, `name`, `category`, `unit`, `storage_type`, `shelf_life_days`, `selling_price`, `is_active`) VALUES ('PROD-WS-001', '4710018123456', 'We Sweet 鮮奶捲', '冷藏甜點', '盒', 'CHILLED', 4, 99.0, 1);
INSERT INTO `products` (`id`, `barcode`, `name`, `category`, `unit`, `storage_type`, `shelf_life_days`, `selling_price`, `is_active`) VALUES ('PROD-MK-002', '4710105012345', '光泉全脂鮮乳 936ml', '冷藏乳品', '瓶', 'CHILLED', 12, 86.0, 1);
INSERT INTO `products` (`id`, `barcode`, `name`, `category`, `unit`, `storage_type`, `shelf_life_days`, `selling_price`, `is_active`) VALUES ('PROD-VG-003', '4719888000112', '產銷履歷有機高麗菜', '生鮮蔬果', '顆', 'CHILLED', 5, 65.0, 1);
INSERT INTO `products` (`id`, `barcode`, `name`, `category`, `unit`, `storage_type`, `shelf_life_days`, `selling_price`, `is_active`) VALUES ('PROD-BK-004', '4710099556677', '全聯阪急麵包 奶酥菠蘿', '烘焙麵包', '個', 'AMBIENT', 2, 39.0, 1);
INSERT INTO `products` (`id`, `barcode`, `name`, `category`, `unit`, `storage_type`, `shelf_life_days`, `selling_price`, `is_active`) VALUES ('PROD-FZ-005', '4710222334455', '灣仔碼頭高麗菜豬肉水餃', '冷凍食品', '包', 'FROZEN', 180, 135.0, 1);
INSERT INTO `products` (`id`, `barcode`, `name`, `category`, `unit`, `storage_type`, `shelf_life_days`, `selling_price`, `is_active`) VALUES ('PROD-BF-006', '4713388001928', '澳洲穀飼嫩肩牛排 250g', '冷藏肉品', '盒', 'CHILLED', 5, 229.0, 1);
INSERT INTO `products` (`id`, `barcode`, `name`, `category`, `unit`, `storage_type`, `shelf_life_days`, `selling_price`, `is_active`) VALUES ('PROD-DR-007', '4710126008812', '義美無糖厚濃豆奶 900ml', '冷藏飲品', '瓶', 'CHILLED', 14, 55.0, 1);
INSERT INTO `products` (`id`, `barcode`, `name`, `category`, `unit`, `storage_type`, `shelf_life_days`, `selling_price`, `is_active`) VALUES ('PROD-SN-008', '4710543001122', '樂事九州岩燒海苔洋芋片', '常溫零食', '包', 'AMBIENT', 240, 45.0, 1);

-- Table: suppliers (3 rows)
INSERT INTO `suppliers` (`id`, `name`, `tax_id`, `contact_name`, `phone`, `address`, `payment_terms`, `supplier_status`) VALUES ('SUP-001', '光泉牧場股份有限公司', '04313172', '吳經理', '02-2798-1234', '台北市內湖區瑞光路502號', '月結30天', 'ACTIVE');
INSERT INTO `suppliers` (`id`, `name`, `tax_id`, `contact_name`, `phone`, `address`, `payment_terms`, `supplier_status`) VALUES ('SUP-002', '全聯阪急烘焙中央工廠', '53928174', '許廠長', '03-321-8899', '桃園市蘆竹區南崁路二段88號', '月結15天', 'ACTIVE');
INSERT INTO `suppliers` (`id`, `name`, `tax_id`, `contact_name`, `phone`, `address`, `payment_terms`, `supplier_status`) VALUES ('SUP-003', '雲林西螺產銷班農產公司', '28471920', '李班長', '05-586-2211', '雲林縣西螺鎮振興路100號', '月結30天', 'ACTIVE');

-- Table: product_batches (15 rows)
INSERT INTO `product_batches` (`id`, `product_id`, `supplier_id`, `batch_number`, `manufacture_date`, `expiry_date`, `unit_cost`) VALUES ('BATCH-WS-20261209', 'PROD-WS-001', 'SUP-002', 'WS-261205-A', '2026-12-05', '2026-12-09', 58.0);
INSERT INTO `product_batches` (`id`, `product_id`, `supplier_id`, `batch_number`, `manufacture_date`, `expiry_date`, `unit_cost`) VALUES ('BATCH-WS-20261212', 'PROD-WS-001', 'SUP-002', 'WS-261208-B', '2026-12-08', '2026-12-12', 58.0);
INSERT INTO `product_batches` (`id`, `product_id`, `supplier_id`, `batch_number`, `manufacture_date`, `expiry_date`, `unit_cost`) VALUES ('BATCH-MK-20261210', 'PROD-MK-002', 'SUP-001', 'KC-261129-A', '2026-11-29', '2026-12-10', 55.0);
INSERT INTO `product_batches` (`id`, `product_id`, `supplier_id`, `batch_number`, `manufacture_date`, `expiry_date`, `unit_cost`) VALUES ('BATCH-MK-20261215', 'PROD-MK-002', 'SUP-001', 'KC-261203-B', '2026-12-03', '2026-12-15', 55.0);
INSERT INTO `product_batches` (`id`, `product_id`, `supplier_id`, `batch_number`, `manufacture_date`, `expiry_date`, `unit_cost`) VALUES ('BATCH-MK-20261219', 'PROD-MK-002', 'SUP-001', 'KC-261207-C', '2026-12-07', '2026-12-19', 55.0);
INSERT INTO `product_batches` (`id`, `product_id`, `supplier_id`, `batch_number`, `manufacture_date`, `expiry_date`, `unit_cost`) VALUES ('BATCH-VG-EXPIRED', 'PROD-VG-003', 'SUP-003', 'VG-261203-A', '2026-12-03', '2026-12-08', 35.0);
INSERT INTO `product_batches` (`id`, `product_id`, `supplier_id`, `batch_number`, `manufacture_date`, `expiry_date`, `unit_cost`) VALUES ('BATCH-VG-20261210', 'PROD-VG-003', 'SUP-003', 'VG-261205-B', '2026-12-05', '2026-12-10', 35.0);
INSERT INTO `product_batches` (`id`, `product_id`, `supplier_id`, `batch_number`, `manufacture_date`, `expiry_date`, `unit_cost`) VALUES ('BATCH-BK-20261209', 'PROD-BK-004', 'SUP-002', 'BK-261207-A', '2026-12-07', '2026-12-09', 21.0);
INSERT INTO `product_batches` (`id`, `product_id`, `supplier_id`, `batch_number`, `manufacture_date`, `expiry_date`, `unit_cost`) VALUES ('BATCH-BK-EXPIRED', 'PROD-BK-004', 'SUP-002', 'BK-261206-OLD', '2026-12-06', '2026-12-08', 21.0);
INSERT INTO `product_batches` (`id`, `product_id`, `supplier_id`, `batch_number`, `manufacture_date`, `expiry_date`, `unit_cost`) VALUES ('BATCH-FZ-20270601', 'PROD-FZ-005', 'SUP-001', 'WC-261201-F', '2026-12-01', '2027-06-01', 88.0);
INSERT INTO `product_batches` (`id`, `product_id`, `supplier_id`, `batch_number`, `manufacture_date`, `expiry_date`, `unit_cost`) VALUES ('BATCH-BF-20261209', 'PROD-BF-006', 'SUP-003', 'BF-261204-A', '2026-12-04', '2026-12-09', 148.0);
INSERT INTO `product_batches` (`id`, `product_id`, `supplier_id`, `batch_number`, `manufacture_date`, `expiry_date`, `unit_cost`) VALUES ('BATCH-BF-20261213', 'PROD-BF-006', 'SUP-003', 'BF-261208-B', '2026-12-08', '2026-12-13', 148.0);
INSERT INTO `product_batches` (`id`, `product_id`, `supplier_id`, `batch_number`, `manufacture_date`, `expiry_date`, `unit_cost`) VALUES ('BATCH-DR-20261210', 'PROD-DR-007', 'SUP-001', 'DR-261126-A', '2026-11-26', '2026-12-10', 32.0);
INSERT INTO `product_batches` (`id`, `product_id`, `supplier_id`, `batch_number`, `manufacture_date`, `expiry_date`, `unit_cost`) VALUES ('BATCH-DR-20261220', 'PROD-DR-007', 'SUP-001', 'DR-261206-B', '2026-12-06', '2026-12-20', 32.0);
INSERT INTO `product_batches` (`id`, `product_id`, `supplier_id`, `batch_number`, `manufacture_date`, `expiry_date`, `unit_cost`) VALUES ('BATCH-SN-20270801', 'PROD-SN-008', 'SUP-002', 'SN-261201-A', '2026-12-01', '2027-08-01', 24.0);

-- Table: promotions (5 rows)
INSERT INTO `promotions` (`id`, `name`, `promo_type`, `discount_value`, `target_condition`, `start_date`, `end_date`, `is_active`) VALUES ('PROMO-XSG-60', '惜食光 6 折（距離到期 ≤ 8 小時）', 'DISCOUNT_RATE', 0.6, 'NEAR_EXPIRY_LTE_8H;BATCHES:BATCH-WS-20261209', '2026-12-09 00:00:00', '2026-12-10 23:59:59', 1);
INSERT INTO `promotions` (`id`, `name`, `promo_type`, `discount_value`, `target_condition`, `start_date`, `end_date`, `is_active`) VALUES ('PROMO-XSG-80', '惜食光 8 折（距離到期 8~24 小時）', 'DISCOUNT_RATE', 0.8, 'NEAR_EXPIRY_8_TO_24H;BATCHES:BATCH-MK-20261210', '2026-12-09 00:00:00', '2026-12-11 23:59:59', 1);
INSERT INTO `promotions` (`id`, `name`, `promo_type`, `discount_value`, `target_condition`, `start_date`, `end_date`, `is_active`) VALUES ('PROMO-PTS-3X', '會員滿額贈點（單筆滿 NT$200 福利點數 3 倍送）', 'POINTS_MULTIPLIER', 3.0, 'MIN_SPEND:200;MEMBER_ONLY:true', '2026-12-01 00:00:00', '2026-12-31 23:59:59', 1);
INSERT INTO `promotions` (`id`, `name`, `promo_type`, `discount_value`, `target_condition`, `start_date`, `end_date`, `is_active`) VALUES ('PROMO-BOGO-SN008', '會員限時：樂事海苔洋芋片 買一送一', 'BOGO', 0.5, 'PRODUCT:PROD-SN-008;RULE:BOGO', '2026-12-01 00:00:00', '2026-12-31 23:59:59', 1);
INSERT INTO `promotions` (`id`, `name`, `promo_type`, `discount_value`, `target_condition`, `start_date`, `end_date`, `is_active`) VALUES ('PROMO-2ND50-DR007', '冷藏飲品特惠：義美無糖厚濃豆奶 第二件五折', 'DISCOUNT_RATE', 0.5, 'PRODUCT:PROD-DR-007;RULE:SECOND_ITEM_50_OFF', '2026-12-01 00:00:00', '2026-12-31 23:59:59', 1);

-- Table: sales_orders (2 rows)
INSERT INTO `sales_orders` (`id`, `store_id`, `channel`, `member_id`, `subtotal_amount`, `discount_amount`, `final_amount`, `earned_points`, `created_at`) VALUES ('ORD-20261209-0001', 'STORE-TPE-001', 'POS_STORE', 'MEM-880123', 185.0, 56.8, 128.2, 3, '2026-12-09 16:05:10');
INSERT INTO `sales_orders` (`id`, `store_id`, `channel`, `member_id`, `subtotal_amount`, `discount_amount`, `final_amount`, `earned_points`, `created_at`) VALUES ('ORD-20261209-0002', 'STORE-TPE-001', 'PX_GO_DELIVERY', 'MEM-880456', 360.0, 45.0, 315.0, 27, '2026-12-09 16:18:45');

-- Table: sales_order_items (4 rows)
INSERT INTO `sales_order_items` (`id`, `order_id`, `product_id`, `batch_id`, `quantity`, `unit_price`, `applied_promo_id`) VALUES ('SOI-0001-1', 'ORD-20261209-0001', 'PROD-WS-001', 'BATCH-WS-20261209', 1, 59.4, 'PROMO-XSG-60');
INSERT INTO `sales_order_items` (`id`, `order_id`, `product_id`, `batch_id`, `quantity`, `unit_price`, `applied_promo_id`) VALUES ('SOI-0001-2', 'ORD-20261209-0001', 'PROD-MK-002', 'BATCH-MK-20261210', 1, 68.8, 'PROMO-XSG-80');
INSERT INTO `sales_order_items` (`id`, `order_id`, `product_id`, `batch_id`, `quantity`, `unit_price`, `applied_promo_id`) VALUES ('SOI-0002-1', 'ORD-20261209-0002', 'PROD-FZ-005', 'BATCH-FZ-20270601', 2, 135.0, NULL);
INSERT INTO `sales_order_items` (`id`, `order_id`, `product_id`, `batch_id`, `quantity`, `unit_price`, `applied_promo_id`) VALUES ('SOI-0002-2', 'ORD-20261209-0002', 'PROD-SN-008', 'BATCH-SN-20270801', 2, 22.5, 'PROMO-BOGO-SN008');

-- Table: scrap_records (1 rows)
INSERT INTO `scrap_records` (`id`, `store_id`, `product_id`, `batch_id`, `scrap_qty`, `cost_loss`, `reason`, `created_at`) VALUES ('SCRAP-20261209-001', 'STORE-TPE-001', 'PROD-VG-003', 'BATCH-VG-EXPIRED', 4, 140.0, '過期報廢（葉菜逾效期未售出）', '2026-12-09 09:05:00');

-- Table: work_schedules (2 rows)
INSERT INTO `work_schedules` (`id`, `employee_id`, `store_id`, `work_date`, `shift_type`, `start_time`, `end_time`, `department`) VALUES ('SCH-20261206-01', 'EMP-002', 'STORE-TPE-001', '2026-12-09', 'MORNING', '07:30:00', '16:30:00', '生鮮部');
INSERT INTO `work_schedules` (`id`, `employee_id`, `store_id`, `work_date`, `shift_type`, `start_time`, `end_time`, `department`) VALUES ('SCH-20261206-02', 'EMP-003', 'STORE-TPE-001', '2026-12-09', 'EVENING', '14:00:00', '22:00:00', '收銀課');

-- Table: attendance_records (2 rows)
INSERT INTO `attendance_records` (`id`, `employee_id`, `schedule_id`, `clock_in`, `clock_out`, `actual_work_hours`, `overtime_hours`, `attendance_status`) VALUES ('ATT-20261206-01', 'EMP-002', 'SCH-20261206-01', '2026-12-09 07:28:00', '2026-12-09 17:30:00', 9.0, 1.0, 'NORMAL');
INSERT INTO `attendance_records` (`id`, `employee_id`, `schedule_id`, `clock_in`, `clock_out`, `actual_work_hours`, `overtime_hours`, `attendance_status`) VALUES ('ATT-20261206-02', 'EMP-003', 'SCH-20261206-02', '2026-12-09 13:57:00', '2026-12-09 22:05:00', 8.0, 0.0, 'NORMAL');

-- Table: support_records (1 rows)
INSERT INTO `support_records` (`id`, `employee_id`, `original_store_id`, `support_store_id`, `original_department`, `support_department`, `support_date`, `start_time`, `end_time`, `support_hours`, `support_status`) VALUES ('SUPP-20261206-01', 'EMP-002', 'STORE-TPE-001', 'STORE-TPE-002', '生鮮部', '生鮮部', '2026-12-09', '13:00:00', '16:00:00', 3.0, 'COMPLETED');

-- Table: salary_records (2 rows)
INSERT INTO `salary_records` (`id`, `employee_id`, `store_id`, `salary_year`, `salary_month`, `base_salary`, `hourly_rate`, `total_work_hours`, `overtime_hours`, `overtime_pay`, `attendance_bonus`, `other_allowance`, `total_deduction`, `net_salary`, `payment_status`) VALUES ('SAL-202611-EMP002', 'EMP-002', 'STORE-TPE-001', 2026, 11, 36000.0, NULL, 176.0, 4.0, 804.0, 2000.0, 1500.0, 1304.0, 39000.0, 'PAID');
INSERT INTO `salary_records` (`id`, `employee_id`, `store_id`, `salary_year`, `salary_month`, `base_salary`, `hourly_rate`, `total_work_hours`, `overtime_hours`, `overtime_pay`, `attendance_bonus`, `other_allowance`, `total_deduction`, `net_salary`, `payment_status`) VALUES ('SAL-202611-EMP003', 'EMP-003', 'STORE-TPE-001', 2026, 11, NULL, 195.0, 96.0, 0.0, 0.0, 0.0, 500.0, 420.0, 18800.0, 'CONFIRMED');

-- Table: purchase_orders (1 rows)
INSERT INTO `purchase_orders` (`id`, `supplier_id`, `store_id`, `employee_id`, `order_date`, `expected_delivery_date`, `total_amount`, `order_status`) VALUES ('PO-20261203-001', 'SUP-001', 'STORE-TPE-001', 'EMP-002', '2026-12-06', '2026-12-08', 5500.0, 'RECEIVED');

-- Table: purchase_order_items (1 rows)
INSERT INTO `purchase_order_items` (`id`, `purchase_order_id`, `product_id`, `ordered_qty`, `unit_cost`, `subtotal_amount`) VALUES ('POI-20261203-001-1', 'PO-20261203-001', 'PROD-MK-002', 100, 55.0, 5500.0);

-- Table: receiving_records (1 rows)
INSERT INTO `receiving_records` (`id`, `purchase_order_item_id`, `batch_id`, `employee_id`, `received_at`, `received_qty`, `accepted_qty`, `rejected_qty`, `inspection_status`, `rejection_reason`) VALUES ('RCV-20261205-001', 'POI-20261203-001-1', 'BATCH-MK-20261210', 'EMP-002', '2026-12-08 06:45:00', 100, 98, 2, 'PARTIAL_PASS', '2瓶外包裝凹損退回供應商');

-- Table: inventory (21 rows)
INSERT INTO `inventory` (`id`, `store_id`, `batch_id`, `storage_location`, `quantity`, `updated_at`) VALUES ('INV-TPE001-WS09-SF', 'STORE-TPE-001', 'BATCH-WS-20261209', 'SALES_FLOOR', 8, '2026-12-09 16:00:00');
INSERT INTO `inventory` (`id`, `store_id`, `batch_id`, `storage_location`, `quantity`, `updated_at`) VALUES ('INV-TPE001-WS09-WH', 'STORE-TPE-001', 'BATCH-WS-20261209', 'WAREHOUSE', 6, '2026-12-09 09:15:00');
INSERT INTO `inventory` (`id`, `store_id`, `batch_id`, `storage_location`, `quantity`, `updated_at`) VALUES ('INV-TPE001-WS12-WH', 'STORE-TPE-001', 'BATCH-WS-20261212', 'WAREHOUSE', 24, '2026-12-09 08:00:00');
INSERT INTO `inventory` (`id`, `store_id`, `batch_id`, `storage_location`, `quantity`, `updated_at`) VALUES ('INV-TPE001-MK10-SF', 'STORE-TPE-001', 'BATCH-MK-20261210', 'SALES_FLOOR', 14, '2026-12-09 16:00:00');
INSERT INTO `inventory` (`id`, `store_id`, `batch_id`, `storage_location`, `quantity`, `updated_at`) VALUES ('INV-TPE001-MK10-WH', 'STORE-TPE-001', 'BATCH-MK-20261210', 'WAREHOUSE', 10, '2026-12-09 08:30:00');
INSERT INTO `inventory` (`id`, `store_id`, `batch_id`, `storage_location`, `quantity`, `updated_at`) VALUES ('INV-TPE001-MK15-WH', 'STORE-TPE-001', 'BATCH-MK-20261215', 'WAREHOUSE', 32, '2026-12-09 08:00:00');
INSERT INTO `inventory` (`id`, `store_id`, `batch_id`, `storage_location`, `quantity`, `updated_at`) VALUES ('INV-TPE001-MK19-WH', 'STORE-TPE-001', 'BATCH-MK-20261219', 'WAREHOUSE', 40, '2026-12-09 08:00:00');
INSERT INTO `inventory` (`id`, `store_id`, `batch_id`, `storage_location`, `quantity`, `updated_at`) VALUES ('INV-TPE001-VGEXP-SF', 'STORE-TPE-001', 'BATCH-VG-EXPIRED', 'SALES_FLOOR', 5, '2026-12-09 07:30:00');
INSERT INTO `inventory` (`id`, `store_id`, `batch_id`, `storage_location`, `quantity`, `updated_at`) VALUES ('INV-TPE001-VG10-SF', 'STORE-TPE-001', 'BATCH-VG-20261210', 'SALES_FLOOR', 12, '2026-12-09 08:00:00');
INSERT INTO `inventory` (`id`, `store_id`, `batch_id`, `storage_location`, `quantity`, `updated_at`) VALUES ('INV-TPE001-VG10-WH', 'STORE-TPE-001', 'BATCH-VG-20261210', 'WAREHOUSE', 18, '2026-12-09 08:00:00');
INSERT INTO `inventory` (`id`, `store_id`, `batch_id`, `storage_location`, `quantity`, `updated_at`) VALUES ('INV-TPE001-BK09-SF', 'STORE-TPE-001', 'BATCH-BK-20261209', 'SALES_FLOOR', 11, '2026-12-09 14:00:00');
INSERT INTO `inventory` (`id`, `store_id`, `batch_id`, `storage_location`, `quantity`, `updated_at`) VALUES ('INV-TPE001-BKEXP-SF', 'STORE-TPE-001', 'BATCH-BK-EXPIRED', 'SALES_FLOOR', 3, '2026-12-09 07:30:00');
INSERT INTO `inventory` (`id`, `store_id`, `batch_id`, `storage_location`, `quantity`, `updated_at`) VALUES ('INV-TPE001-FZ-SF', 'STORE-TPE-001', 'BATCH-FZ-20270601', 'SALES_FLOOR', 26, '2026-12-09 15:00:00');
INSERT INTO `inventory` (`id`, `store_id`, `batch_id`, `storage_location`, `quantity`, `updated_at`) VALUES ('INV-TPE001-FZ-WH', 'STORE-TPE-001', 'BATCH-FZ-20270601', 'WAREHOUSE', 50, '2026-12-09 08:00:00');
INSERT INTO `inventory` (`id`, `store_id`, `batch_id`, `storage_location`, `quantity`, `updated_at`) VALUES ('INV-TPE001-BF09-SF', 'STORE-TPE-001', 'BATCH-BF-20261209', 'SALES_FLOOR', 5, '2026-12-09 15:30:00');
INSERT INTO `inventory` (`id`, `store_id`, `batch_id`, `storage_location`, `quantity`, `updated_at`) VALUES ('INV-TPE001-BF13-WH', 'STORE-TPE-001', 'BATCH-BF-20261213', 'WAREHOUSE', 16, '2026-12-09 08:00:00');
INSERT INTO `inventory` (`id`, `store_id`, `batch_id`, `storage_location`, `quantity`, `updated_at`) VALUES ('INV-TPE001-DR10-SF', 'STORE-TPE-001', 'BATCH-DR-20261210', 'SALES_FLOOR', 9, '2026-12-09 12:00:00');
INSERT INTO `inventory` (`id`, `store_id`, `batch_id`, `storage_location`, `quantity`, `updated_at`) VALUES ('INV-TPE001-DR20-SF', 'STORE-TPE-001', 'BATCH-DR-20261220', 'SALES_FLOOR', 20, '2026-12-09 12:00:00');
INSERT INTO `inventory` (`id`, `store_id`, `batch_id`, `storage_location`, `quantity`, `updated_at`) VALUES ('INV-TPE001-DR20-WH', 'STORE-TPE-001', 'BATCH-DR-20261220', 'WAREHOUSE', 36, '2026-12-09 08:00:00');
INSERT INTO `inventory` (`id`, `store_id`, `batch_id`, `storage_location`, `quantity`, `updated_at`) VALUES ('INV-TPE001-SN-SF', 'STORE-TPE-001', 'BATCH-SN-20270801', 'SALES_FLOOR', 30, '2026-12-09 12:00:00');
INSERT INTO `inventory` (`id`, `store_id`, `batch_id`, `storage_location`, `quantity`, `updated_at`) VALUES ('INV-TPE001-SN-WH', 'STORE-TPE-001', 'BATCH-SN-20270801', 'WAREHOUSE', 60, '2026-12-09 08:00:00');

-- Table: replenishment_records (2 rows)
INSERT INTO `replenishment_records` (`id`, `store_id`, `batch_id`, `employee_id`, `source_location`, `destination_location`, `replenishment_qty`, `replenished_at`) VALUES ('REP-20261209-001', 'STORE-TPE-001', 'BATCH-MK-20261210', 'EMP-003', 'WAREHOUSE', 'SALES_FLOOR', 24, '2026-12-09 08:30:00');
INSERT INTO `replenishment_records` (`id`, `store_id`, `batch_id`, `employee_id`, `source_location`, `destination_location`, `replenishment_qty`, `replenished_at`) VALUES ('REP-20261209-002', 'STORE-TPE-001', 'BATCH-WS-20261209', 'EMP-002', 'WAREHOUSE', 'SALES_FLOOR', 12, '2026-12-09 09:15:00');

-- Table: stock_counts (1 rows)
INSERT INTO `stock_counts` (`id`, `store_id`, `employee_id`, `count_date`, `count_status`, `approved_by`, `approved_at`) VALUES ('SC-20261206-001', 'STORE-TPE-001', 'EMP-002', '2026-12-09', 'APPROVED', 'EMP-001', '2026-12-09 22:15:00');

-- Table: stock_count_items (1 rows)
INSERT INTO `stock_count_items` (`id`, `stock_count_id`, `inventory_id`, `book_qty`, `actual_qty`, `difference_qty`, `difference_reason`) VALUES ('SCI-20261206-001-1', 'SC-20261206-001', 'INV-TPE001-MK10-SF', 14, 13, -1, '賣場冷藏櫃破損1瓶未即時登記');

-- Table: chart_of_accounts (8 rows)
INSERT INTO `chart_of_accounts` (`id`, `account_code`, `account_name`, `account_type`, `parent_account_id`, `normal_balance`, `is_active`) VALUES ('COA-1101', '1101', '現金與銀行存款', 'ASSET', NULL, 'DEBIT', 1);
INSERT INTO `chart_of_accounts` (`id`, `account_code`, `account_name`, `account_type`, `parent_account_id`, `normal_balance`, `is_active`) VALUES ('COA-1131', '1131', '應收信用卡與電子支付款項', 'ASSET', NULL, 'DEBIT', 1);
INSERT INTO `chart_of_accounts` (`id`, `account_code`, `account_name`, `account_type`, `parent_account_id`, `normal_balance`, `is_active`) VALUES ('COA-1140', '1140', '存貨', 'ASSET', NULL, 'DEBIT', 1);
INSERT INTO `chart_of_accounts` (`id`, `account_code`, `account_name`, `account_type`, `parent_account_id`, `normal_balance`, `is_active`) VALUES ('COA-2141', '2141', '應付帳款', 'LIABILITY', NULL, 'CREDIT', 1);
INSERT INTO `chart_of_accounts` (`id`, `account_code`, `account_name`, `account_type`, `parent_account_id`, `normal_balance`, `is_active`) VALUES ('COA-4101', '4101', '銷貨收入', 'REVENUE', NULL, 'CREDIT', 1);
INSERT INTO `chart_of_accounts` (`id`, `account_code`, `account_name`, `account_type`, `parent_account_id`, `normal_balance`, `is_active`) VALUES ('COA-4102', '4102', '銷貨折讓', 'REVENUE', 'COA-4101', 'DEBIT', 1);
INSERT INTO `chart_of_accounts` (`id`, `account_code`, `account_name`, `account_type`, `parent_account_id`, `normal_balance`, `is_active`) VALUES ('COA-5120', '5120', '存貨報廢損失', 'EXPENSE', NULL, 'DEBIT', 1);
INSERT INTO `chart_of_accounts` (`id`, `account_code`, `account_name`, `account_type`, `parent_account_id`, `normal_balance`, `is_active`) VALUES ('COA-6101', '6101', '薪資費用', 'EXPENSE', NULL, 'DEBIT', 1);

-- Table: accounting_periods (1 rows)
INSERT INTO `accounting_periods` (`id`, `period_year`, `period_month`, `start_date`, `end_date`, `period_status`, `closed_by`, `closed_at`) VALUES ('AP-2026-12', 2026, 12, '2026-12-01', '2026-12-31', 'OPEN', NULL, NULL);

-- Table: journal_entries (2 rows)
INSERT INTO `journal_entries` (`id`, `voucher_no`, `voucher_date`, `accounting_period_id`, `store_id`, `source_type`, `source_id`, `description`, `created_by`, `approved_by`, `approved_at`, `posting_status`, `posted_at`) VALUES ('JE-20261209-0001', 'VCH-20261209-0001', '2026-12-09', 'AP-2026-12', 'STORE-TPE-001', 'SALES', 'ORD-20261209-0001', '台北大安店 POS 惜食光銷貨與折讓入帳', 'EMP-004', 'EMP-004', '2026-12-09 16:20:00', 'POSTED', '2026-12-09 16:21:00');
INSERT INTO `journal_entries` (`id`, `voucher_no`, `voucher_date`, `accounting_period_id`, `store_id`, `source_type`, `source_id`, `description`, `created_by`, `approved_by`, `approved_at`, `posting_status`, `posted_at`) VALUES ('JE-20261209-0002', 'VCH-20261209-0002', '2026-12-09', 'AP-2026-12', 'STORE-TPE-001', 'SCRAP', 'SCRAP-20261209-001', '台北大安店生鮮過期報廢成本認列', 'EMP-004', 'EMP-004', '2026-12-09 16:20:00', 'POSTED', '2026-12-09 16:21:00');

-- Table: journal_entry_lines (5 rows)
INSERT INTO `journal_entry_lines` (`id`, `journal_entry_id`, `account_id`, `debit_amount`, `credit_amount`, `line_description`) VALUES ('JEL-0001-1', 'JE-20261209-0001', 'COA-1131', 128.2, 0.0, 'PX Pay 電子支付收款');
INSERT INTO `journal_entry_lines` (`id`, `journal_entry_id`, `account_id`, `debit_amount`, `credit_amount`, `line_description`) VALUES ('JEL-0001-2', 'JE-20261209-0001', 'COA-4102', 56.8, 0.0, '惜食光促銷折讓金額');
INSERT INTO `journal_entry_lines` (`id`, `journal_entry_id`, `account_id`, `debit_amount`, `credit_amount`, `line_description`) VALUES ('JEL-0001-3', 'JE-20261209-0001', 'COA-4101', 0.0, 185.0, 'POS 門市銷貨原價總額');
INSERT INTO `journal_entry_lines` (`id`, `journal_entry_id`, `account_id`, `debit_amount`, `credit_amount`, `line_description`) VALUES ('JEL-0002-1', 'JE-20261209-0002', 'COA-5120', 140.0, 0.0, '產銷履歷有機高麗菜過期報廢損失 (4 顆 × 進價 $35)');
INSERT INTO `journal_entry_lines` (`id`, `journal_entry_id`, `account_id`, `debit_amount`, `credit_amount`, `line_description`) VALUES ('JEL-0002-2', 'JE-20261209-0002', 'COA-1140', 0.0, 140.0, '沖減生鮮存貨成本');

-- Table: sales_payments (2 rows)
INSERT INTO `sales_payments` (`id`, `order_id`, `payment_method`, `transaction_type`, `amount`, `payment_status`, `transaction_reference`, `paid_at`) VALUES ('SPAY-20261209-0001', 'ORD-20261209-0001', 'PX_PAY', 'PAYMENT', 128.2, 'SUCCESS', 'PXPAY-9988776611', '2026-12-09 16:05:12');
INSERT INTO `sales_payments` (`id`, `order_id`, `payment_method`, `transaction_type`, `amount`, `payment_status`, `transaction_reference`, `paid_at`) VALUES ('SPAY-20261209-0002', 'ORD-20261209-0002', 'CREDIT_CARD', 'PAYMENT', 315.0, 'SUCCESS', 'CC-4455667788', '2026-12-09 16:18:48');

-- Table: store_daily_closings (1 rows)
INSERT INTO `store_daily_closings` (`id`, `store_id`, `business_date`, `opening_cash_amount`, `system_cash_amount`, `counted_cash_amount`, `cash_difference`, `system_card_amount`, `actual_card_amount`, `system_e_payment_amount`, `actual_e_payment_amount`, `closing_status`, `closed_by`, `reviewed_by`, `closed_at`) VALUES ('CLOSE-TPE001-20261206', 'STORE-TPE-001', '2026-12-09', 10000.0, 10000.0, 10000.0, 0.0, 315.0, 315.0, 128.2, 128.2, 'CLOSED', 'EMP-003', 'EMP-001', '2026-12-09 22:20:00');

-- Table: expense_records (1 rows)
INSERT INTO `expense_records` (`id`, `store_id`, `submitted_by`, `expense_date`, `expense_category`, `description`, `amount`, `payment_method`, `receipt_number`, `expense_status`, `approved_by`, `paid_at`) VALUES ('EXP-20261206-001', 'STORE-TPE-001', 'EMP-001', '2026-12-09', '水電冷鏈維修費', '冷藏開放櫃濾網清潔與溫度校正', 1800.0, 'PETTY_CASH', 'AB-12345678', 'PAID', 'EMP-004', '2026-12-09 15:00:00');

-- Table: accounts_payable (1 rows)
INSERT INTO `accounts_payable` (`id`, `supplier_id`, `purchase_order_id`, `invoice_number`, `invoice_date`, `due_date`, `invoice_amount`, `payable_status`, `created_at`) VALUES ('AP-20261205-001', 'SUP-001', 'PO-20261203-001', 'CD-87654321', '2026-12-08', '2027-01-08', 5390.0, 'PARTIALLY_PAID', '2026-12-08 14:00:00');

-- Table: accounts_payable_payments (1 rows)
INSERT INTO `accounts_payable_payments` (`id`, `payable_id`, `paid_by`, `payment_date`, `payment_method`, `paid_amount`, `transaction_reference`) VALUES ('APP-20261206-001', 'AP-20261205-001', 'EMP-004', '2026-12-09', 'BANK_TRANSFER', 2000.0, 'WIRE-20261206-0088');

-- Table: payroll_payments (1 rows)
INSERT INTO `payroll_payments` (`id`, `salary_record_id`, `paid_amount`, `payment_method`, `transaction_reference`, `paid_at`) VALUES ('PPAY-20261205-001', 'SAL-202611-EMP002', 39000.0, 'BANK_TRANSFER', 'PAYROLL-20261205-002', '2026-12-08 10:00:00');

SET FOREIGN_KEY_CHECKS = 1;
