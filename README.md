# 全聯（PX Mart）ERP — 銷售與行銷管理模組

> 管理資訊系統專題｜模組 2：**銷售與行銷管理（門市 POS、全聯小時達 & 惜食光促銷）**  
> 嚴格遵循全聯 ERP 四大模組官方 Schema（29 張資料表、250 個欄位，v2.0.0），並已通過 `validate_schema.py --strict-missing` 全項檢核。

---

## 核心功能亮點

1. **門市調撥與上架（FEFO / FIFO 原則）**
   - 門市向總倉／倉庫（`WAREHOUSE`）申請要貨上架至賣場（`SALES_FLOOR`）。
   - 自動依 `product_batches.expiry_date` 先到期先出原則跨批號配量，嚴格排除已過期批號，並產生 `replenishment_records` 跨模組拋轉紀錄。
2. **促銷與動態定價引擎（最大亮點）**
   - **全聯「惜食光」自動化**：即時偵測賣場距離到期日 ≤ 24 小時之生鮮／冷藏／烘焙批號（≤ 8 小時建議 6 折、8~24 小時建議 8 折），提供單筆與批次「一鍵套用促銷標籤」與電子價籤（ESL）預覽；已過期品自動標紅並引導一鍵轉報廢。
   - **會員促銷活動管理（`promotions`）**：支援設定滿額贈點（福利點數倍數 `POINTS_MULTIPLIER`）、指定商品買一送一（`BOGO`）與第二件五折（`DISCOUNT_RATE`）。
   - **頁首門市模擬時鐘**：可於簡報展示時即時切換「10:00 早班 / 16:30 惜食光尖峰 / 23:15 打烊清點」，動態觀察批號自動進入 8 折、6 折與過期攔截狀態。
3. **模擬 POS 結帳、全聯小時達訂單與商品報廢單**
   - 支援切換實體門市 `POS_STORE` 與全聯小時達 `PX_GO_DELIVERY`，自動套用最優折扣並試算福利點數（未報會員為 0 點）。
   - 結帳後寫入 `sales_orders` + `sales_order_items` 並即時扣減門市該批號 `inventory.quantity`。
   - 已過期批號於 POS 強制攔截（Hard Block），引導執行「商品報廢單（`scrap_records`）」，嚴格依 `scrap_qty × product_batches.unit_cost` 認列成本損失並扣減庫存。
4. **對外連動：每日營運數據拋轉財務會計（自動生成借貸平衡分錄）**
   - 即時彙總當日「銷售原價總額、折扣折讓金額（拆解惜食光 vs 會員活動）、實收淨額、過期報廢損耗」。
   - 自動生成符合複式簿記借貸平衡（`SUM(debit_amount) === SUM(credit_amount)`）之 `SALES` 與 `SCRAP` 傳票（`journal_entries` + `journal_entry_lines`），支援一鍵拋轉與下載財務對接 JSON。

---

## 本機啟動方式

技術棧僅採用核心框架：**Next.js (App Router) + React + TypeScript + Tailwind CSS**，未安裝額外第三方套件。

```bash
npm install
npm run dev
```

開啟瀏覽器前往 `http://localhost:3000` 即可操作完整互動系統（右上角「重置示範」可隨時還原初始資料供簡報反覆演練）。

---

## MySQL 資料庫檔案說明（`db/`）

| 檔案路徑 | 說明 |
| :--- | :--- |
| `db/schema_mysql_all.sql` | 全聯 ERP 官方完整 29 張表 MySQL 8.0+ DDL（依外鍵拓撲排序） |
| `db/schema_mysql_marketing.sql` | 銷售與行銷模組 4 張表獨立 DDL |
| `db/seed_mysql_all.sql` | 台北大安店（`STORE-TPE-001`）全模組測試假資料 SQL INSERT |
| `db/seed_mysql_marketing.sql` | 銷售與行銷模組 4 張表測試假資料 SQL INSERT |
| `db/mock_data.json` | 系統內建完整 29 表種子資料 JSON（已通過 `--strict-missing` 驗證） |

詳細架構圖與 MySQL 匯入指令請見 [`docs/ARCHITECTURE_AND_CROSS_MODULE.md`](./docs/ARCHITECTURE_AND_CROSS_MODULE.md)。

---

## Git / GitHub 團隊協作流程（對照 HackMD 教學）

本專案已依團隊 Git 教學規範（`https://hackmd.io/@yitian717/BkVQS1hV-g`）於 `development` 分支完成提交並發送 Pull Request（Merge Request）。若後續需對接團隊共用 Upstream Repository，可依以下步驟操作：

```bash
# 1. 新增團隊專案為 team remote
git remote add team <團隊GitHub專案網址.git>

# 2. 同步團隊最新 development 進度
git fetch team
git pull team development

# 3. 推送自己的進度至個人 origin 的 development 分支，再於 GitHub 發起 Pull Request 請組長核准合併
git push -u origin development
```
