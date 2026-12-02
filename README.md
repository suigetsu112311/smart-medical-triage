# 掛號與 AI 預診系統

一個結合 **Vue 3**、**Node.js / Express**、**HL7 FHIR (TW Core IG)** 與 **Google Gemini** 的雙角色醫療掛號與預診輔助系統。系統將病人掛號流程與醫師端 AI 預診分析解耦，讓病人能順暢完成掛號，並由醫師在檢視病歷時按需觸發 AI 評估。

## 系統特色與流程

- **首頁與身分分流**：提供清楚的入口引導進入病人端或醫師端。
- **病人端四步驟掛號**：
  1. 選擇看診日期與醫師
  2. 填寫病人個人資料
  3. 輸入病情主訴
  4. 確認資料並送出掛號（掛號階段不直接阻塞等待 AI 分析）
- **醫師端看診與按需 AI 評估**：
  1. 醫師帳號登入驗證
  2. 依看診日期升降冪排序查看掛號病人清單
  3. 點選病人病歷時動態呼叫 Gemini 進行分析，輸出緊急程度分數、情緒狀態分析、臨床重點摘要與可能風險提示，並支援重新分析
- **FHIR 資料整合**：透過後端服務串接 FHIR 資源管理掛號與臨床觀察紀錄。

## 畫面預覽

### 首頁與病人端掛號流程

- **首頁身分分流（病人端／醫師端）**
  ![首頁身分分流](docs/screenshots/HOME.png)

- **病人端四步驟掛號（步驟一：選擇看診日期與醫師）**
  ![病人端掛號步驟一](docs/screenshots/PATIENT.png)

### 醫師端登入、病歷檢視與 AI 輔助判斷

- **醫師端登入介面**
  ![醫師端登入介面](docs/screenshots/DOCTOR-1.png)

- **醫師端看診工作區（病人清單排序與病歷檢視）**
  ![醫師端看診工作區與病歷檢視](docs/screenshots/DOCTOR-2.png)

- **AI 輔助判斷結果（緊急程度分數、情緒狀態、重點摘要與風險提示）**
  ![AI 輔助判斷結果](docs/screenshots/DOCTOR-3.png)

## 技術棧

- **前端**：Vue 3, JavaScript, HTML, CSS
- **後端**：Node.js, Express, `@google/genai`, dotenv
- **醫療標準與 AI**：HL7 FHIR / TW Core IG, Google Gemini API

## 專案結構

```text
.
├── .gitignore
├── README.md
├── docs/
│   └── screenshots/
│       ├── HOME.png
│       ├── PATIENT.png
│       ├── DOCTOR-1.png
│       ├── DOCTOR-2.png
│       └── DOCTOR-3.png
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── routes/
│   └── services/
└── frontend/
    ├── package.json
    └── src/
```

## 本地啟動步驟

### 1. 啟動後端伺服器

```bash
cd backend
npm install
cp .env.example .env
```

編輯 `backend/.env`，填入你的 `GEMINI_API_KEY` 與 FHIR 伺服器位址後啟動：

```bash
npm start
```

### 2. 啟動前端開發伺服器

開另一個終端機視窗執行：

```bash
cd frontend
npm install
npm run dev
```

## 測試帳號

- **醫師端測試帳號**：姓名輸入 `王大明` 或 `林美玲`，密碼皆為 `123`。

## 注意事項

- 請勿將含有真實金鑰的 `.env` 檔案上傳至版本控制系統（已於 `.gitignore` 設定排除）。
- 本系統之 AI 預診分析結果僅供臨床輔助與展示用途，非正式醫療診斷依據。
