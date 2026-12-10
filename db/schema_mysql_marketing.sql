-- =============================================================================
-- PX Mart ERP Database Schema DDL (MYSQL)
-- Source: references/schema-catalog.json (v2.0.0)
-- Scope : marketing (4 tables)
-- NOTE  : store_id / original_store_id / support_store_id / member_id are
--         indexed VARCHAR(64) external references (stores & members master
--         tables are not yet modeled in the 29-table team consensus schema).
-- =============================================================================

SET NAMES utf8mb4;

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
    product_id VARCHAR(64) NOT NULL COMMENT '商品編號', -- Cross-module FK -> products.id (enable when full schema is loaded)
    batch_id VARCHAR(64) NOT NULL COMMENT '批號', -- Cross-module FK -> product_batches.id (enable when full schema is loaded)
    quantity INTEGER NOT NULL COMMENT '購買數量',
    unit_price DECIMAL(12,2) NOT NULL COMMENT '成交單價',
    applied_promo_id VARCHAR(64) COMMENT '套用促銷活動編號',
    CONSTRAINT fk_sales_order_items_order_id FOREIGN KEY (order_id) REFERENCES sales_orders(id),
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
    product_id VARCHAR(64) NOT NULL COMMENT '商品編號', -- Cross-module FK -> products.id (enable when full schema is loaded)
    batch_id VARCHAR(64) NOT NULL COMMENT '批號', -- Cross-module FK -> product_batches.id (enable when full schema is loaded)
    scrap_qty INTEGER NOT NULL COMMENT '報廢數量',
    cost_loss DECIMAL(12,2) NOT NULL COMMENT '報廢成本損失',
    reason TEXT NOT NULL COMMENT '報廢原因',
    created_at DATETIME NOT NULL COMMENT '報廢時間'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='商品報廢單';
CREATE INDEX idx_scrap_records_store_id ON scrap_records (store_id);
CREATE INDEX idx_scrap_records_product_id ON scrap_records (product_id);
CREATE INDEX idx_scrap_records_batch_id ON scrap_records (batch_id);
