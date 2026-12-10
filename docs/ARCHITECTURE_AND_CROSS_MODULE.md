# 全聯 ERP — 銷售與行銷管理模組架構與跨模組拋轉規格書

本文件依據全聯 ERP 團隊唯一真理 Schema（`schema-catalog.json` v2.0.0，共 4 大模組、29 張資料表、250 個欄位），完整說明 **模組 2：銷售與行銷管理（Sales & Marketing）** 之系統分層、資料庫寫入邊界、商業不變式與跨模組拋轉規格。

---

## 1. 資料庫寫入邊界與關聯設計（Schema Ownership）

| 權限類型 | 資料表 | 本模組用途說明 |
| :--- | :--- | :--- |
| **直接寫入（Owner）** | `promotions` | 惜食光 6/8 折、滿額贈點、買一送一、第二件五折活動規則 |
| **直接寫入（Owner）** | `sales_orders` | 門市 POS（`POS_STORE`）與全聯小時達（`PX_GO_DELIVERY`）訂單主檔 |
| **直接寫入（Owner）** | `sales_order_items` | 訂單批號明細（記錄 `batch_id`、`unit_price`、`applied_promo_id`） |
| **直接寫入（Owner）** | `scrap_records` | 過期未售出或破損商品報廢單（`cost_loss = scrap_qty * unit_cost`） |
| **唯讀參照（生產模組）** | `products`, `product_batches`, `inventory` | 查詢售價、溫層、效期 `expiry_date`、批次進價 `unit_cost`、倉庫/賣場庫存 |
| **拋轉目標（生產模組）** | `replenishment_records`, `inventory` | FEFO 補貨調撥、POS 結帳與報廢單即時扣減門市該批號庫存 |
| **拋轉目標（財務模組）** | `sales_payments`, `journal_entries`, `journal_entry_lines`, `store_daily_closings` | 結帳收款、每日銷售總額、折扣折讓金額與過期報廢損耗自動分錄 |
| **拋轉目標（人資模組）** | `work_schedules` | 非同步推送門市時段單量（`store_id`, `created_at`）供尖峰排班預測 |

> **Schema 治理聲明**：本專案嚴格遵守團隊共識，**未使用**不存在的 `inventory_batches` 表（批號效期與進價統一讀取 `product_batches`，庫存位置與數量讀取 `inventory`），亦未私自發明 `stores` / `members` 資料表。

---

## 2. 端對端跨模組業務流（Mermaid 序列圖）

### 流程 A：門市 FEFO 調撥上架 → 惜食光貼標 → POS／小時達結帳 → 財務與人資拋轉

```mermaid
sequenceDiagram
    participant MKT as 行銷模組 (POS / 惜食光 / 小時達)
    participant PROD as 生產模組 (product_batches / inventory)
    participant FIN as 財務模組 (sales_payments / journal_entries)
    participant HR as 人力模組 (work_schedules)

    MKT->>PROD: 1. 門市向總倉申請要貨 (依 expiry_date FEFO 排序，排除過期批號)
    PROD-->>MKT: 寫入 replenishment_records，WAREHOUSE → SALES_FLOOR 更新庫存
    MKT->>PROD: 2. 掃描賣場生鮮批號 (quantity > 0, expiry_date <= 24h)
    MKT->>MKT: 3. 惜食光一鍵貼標 (<=8h 套用 0.6；8~24h 套用 0.8) 寫入 promotions
    MKT->>MKT: 4. 結帳試算 (惜食光 / 買一送一 / 第二件五折 / 滿額福利點數倍率)
    MKT->>MKT: 5. 寫入 sales_orders & sales_order_items (已過期批號 Hard Block)
    MKT->>PROD: 6. 拋轉扣庫存: SALES_FLOOR inventory.quantity -= quantity
    MKT->>FIN: 7. 拋轉收款: 建立 sales_payments 與每日營收/折讓傳票 (source_type='SALES')
    MKT-->>HR: 8. 非同步提供門市時段單量 (store_id, created_at) 供排班預測
```

### 流程 B：過期商品阻擋 → 報廢單開立 → 財務損耗傳票

```mermaid
sequenceDiagram
    participant POS as 行銷模組 (POS / 報廢作業)
    participant PROD as 生產模組 (product_batches / inventory)
    participant FIN as 財務模組 (journal_entries / journal_entry_lines)

    POS->>PROD: 1. 偵測 expiry_date <= NOW()，POS 強制鎖定禁止結帳
    POS->>PROD: 2. 讀取該批號批次進價 product_batches.unit_cost 與現有庫存
    POS->>POS: 3. 計算 cost_loss = scrap_qty * unit_cost (嚴禁使用售價) 寫入 scrap_records
    POS->>PROD: 4. 拋轉扣庫存: inventory.quantity -= scrap_qty
    POS->>FIN: 5. 拋轉財務傳票 (source_type='SCRAP'): 借 5120 存貨報廢損失 / 貸 1140 存貨
```

---

## 3. 核心數學與業務不變式（Invariants）

1. **訂單金額不變式**：`sales_orders.final_amount === sales_orders.subtotal_amount - sales_orders.discount_amount`
2. **報廢成本不變式**：`scrap_records.cost_loss === scrap_records.scrap_qty * product_batches.unit_cost`（嚴禁使用 `products.selling_price`）
3. **庫存非負不變式**：任何調撥、結帳、報廢前強制檢核 `inventory.quantity >= 異動數量`
4. **食安效期阻擋不變式**：`expiry_date` 已過期之批號禁止 FEFO 上架與 POS 結帳
5. **福利點數規則**：`member_id === null` 時 `earned_points = 0`；會員預設每滿 NT\$100 贈 3 點，命中 `POINTS_MULTIPLIER` 活動自動乘倍率
6. **複式簿記借貸平衡**：拋轉財務 `journal_entries` 前強制檢核 `accounting_periods.period_status === 'OPEN'` 且 `SUM(debit_amount) === SUM(credit_amount)`

---

## 4. 三層模組化程式碼架構

```text
src/
├── types/
│   ├── erp.ts                         # 由官方腳本自動產出之 29 表 TypeScript 介面
│   └── marketing-ui.ts                # 前端檢視模型與 API DTO 型別
├── services/
│   ├── marketing.service.ts           # 純商業規則引擎（FEFO、惜食光、促銷試算、報廢、財務分錄）與 API 呼叫
│   └── marketing-store.server.ts      # Next.js API 後端記憶體資料層與跨模組事件紀錄
├── hooks/
│   └── useMarketingErp.ts             # 前端狀態管理 Hook（時鐘模擬、購物車、表單與 Toast）
├── components/marketing/
│   ├── MarketingErpShell.tsx          # 主版面、門市時鐘切換器與四大功能導覽列
│   ├── ReplenishmentPanel.tsx         # 1. 門市調撥與上架（FEFO / FIFO）
│   ├── PromotionEnginePanel.tsx       # 2. 惜食光自動化與會員促銷引擎
│   ├── PosAndScrapPanel.tsx           # 3. 模擬 POS／全聯小時達結帳與商品報廢單
│   └── FinanceSyncPanel.tsx           # 4. 每日財務連動摘要、借貸平衡傳票與跨模組事件日誌
└── app/api/marketing/                 # Next.js App Router Route Handlers
```

---

## 5. MySQL 8.0+ 資料庫建表與測試資料匯入

```bash
# 1. 建立資料庫
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS px_mart_erp CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

# 2. 匯入官方完整 29 張表 DDL（已依外鍵拓撲排序）
mysql -u root -p px_mart_erp < db/schema_mysql_all.sql

# 3. 匯入全聯台北大安店（STORE-TPE-001）完整測試資料
mysql -u root -p px_mart_erp < db/seed_mysql_all.sql
```
