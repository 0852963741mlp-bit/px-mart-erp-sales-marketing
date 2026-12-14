# 全聯（PX Mart）ERP — MySQL 8.0 資料庫建置與連線帳密說明

> 給全組組員（財務、行銷、人力、生產）：本目錄已包含官方 **29 張資料表、250 個欄位** 完整 MySQL 8.0+ 建表與測試假資料，提供三種最快的建置方式。

---

## 一、資料庫檔案清單（`db/`）

| 檔案名稱 | 用途 |
| :--- | :--- |
| **`db/px_mart_erp_full_init.sql`** | **【最推薦・單檔一鍵匯入】** 自動建立 `px_mart_erp` 資料庫 + 29 張表 DDL + 台北大安店完整測試假資料 |
| `db/schema_mysql_all.sql` | 僅含 29 張官方資料表 MySQL 8.0+ 建表 DDL（已依外鍵拓撲排序） |
| `db/seed_mysql_all.sql` | 僅含 29 張官方資料表測試假資料 `INSERT` |
| `db/schema_mysql_marketing.sql` | 銷售與行銷模組 4 張表獨立 DDL |
| `db/seed_mysql_marketing.sql` | 銷售與行銷模組 4 張表獨立測試資料 |
| `db/mock_data.json` | 完整 29 表 JSON 格式種子資料（已通過 `validate_schema.py --strict-missing` 驗證） |

---

## 二、團隊預設本機開發 MySQL 帳密（搭配 `docker-compose.yml`）

只要組員電腦有安裝 Docker Desktop，在專案根目錄執行一行指令：

```bash
docker compose up -d
```

系統會**自動建立資料庫並自動匯入全部 29 張表與測試資料**，同時啟動 **phpMyAdmin 網頁管理介面**！

| 欄位 | 預設值（亦記錄於 `.env.example`） |
| :--- | :--- |
| **Host（主機）** | `127.0.0.1`（或 `localhost`） |
| **Port（埠號）** | `3306` |
| **Database（資料庫名稱）** | `px_mart_erp` |
| **Username（一般開發帳號）** | `pxmart_user` |
| **Password（一般開發密碼）** | `pxmart2026` |
| **Root Password（最高權限密碼）** | `root2026` |
| **連線字串 (`DATABASE_URL`)** | `mysql://pxmart_user:pxmart2026@127.0.0.1:3306/px_mart_erp` |
| **phpMyAdmin 網頁介面** | `http://localhost:8080`（帳密：`pxmart_user` / `pxmart2026`） |

> 若需重置整個 MySQL 資料庫重新匯入：`docker compose down -v && docker compose up -d`

---

## 三、不用 Docker：MySQL Workbench / XAMPP (phpMyAdmin) / DBeaver 匯入方式

若組員使用本機已安裝的 **XAMPP** 或 **MySQL Workbench**，直接用自己本機的 MySQL 帳號（XAMPP 預設帳號通常為 `root`、密碼為空白）執行以下任一方式：

1. **phpMyAdmin（XAMPP）**：開啟 `http://localhost/phpmyadmin` → 上方點「**匯入 (Import)**」→ 選擇 `db/px_mart_erp_full_init.sql` → 點「執行」即可一次完成建庫、建表與灌入假資料。
2. **MySQL Workbench / DBeaver**：開啟 SQL Editor → 開啟 `db/px_mart_erp_full_init.sql` → 點擊「Execute All（全部執行）」。
3. **命令列（Terminal / CMD）**：
   ```bash
   mysql -u root -p < db/px_mart_erp_full_init.sql
   ```

---

## 四、若全組 4 人想共用「同一台雲端線上 MySQL」

由於本機 Docker 與 GitHub 皆不包含常駐雲端資料庫主機，若四位組員希望連線到**同一組線上雲端 MySQL 帳密**，建議由一位組員申請以下任一免費雲端 MySQL 服務（皆支援 MySQL 8.0 相容協定）：

1. **Aiven for MySQL（Free Tier）** 或 **TiDB Cloud Serverless（免費）** 或 **Railway MySQL**
2. 建立完成後會取得該平台的 `Host`、`Port`、`Username`、`Password`
3. 使用 MySQL Workbench / DBeaver 連線該雲端主機，直接匯入 **`db/px_mart_erp_full_init.sql`**
4. 將平台產生的帳密填回組員各自的 `.env`（參考 `.env.example`），**切勿將真實雲端密碼直接 commit 到公開的 GitHub Repository**。
