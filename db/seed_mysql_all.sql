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
