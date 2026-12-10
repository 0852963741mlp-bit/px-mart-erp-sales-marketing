-- PX Mart ERP Marketing Module (4 Tables) MySQL Seed Data (2026-12-09)
-- Dialect: MySQL 8.0+ | Strictly validated against PX Mart ERP 29-table Schema (v2.0.0)
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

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

SET FOREIGN_KEY_CHECKS = 1;
