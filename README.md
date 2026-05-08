# JobPilot 智能求职 RPA MVP

JobPilot 是一个面向软件工程应届生项目展示的 AI Agent + RPA 求职管理系统。第一阶段 MVP 不接入真实招聘网站，而是通过本地模拟招聘页面采集岗位数据，完成岗位入库、规则匹配评分、推荐理由、风险提示和投递状态管理。

## 功能

- Playwright RPA 从 `local_site/jobs.html` 采集岗位名称、公司、地点、薪资、技术要求、岗位描述和链接。
- FastAPI 提供岗位列表、详情、匹配度分析和投递状态更新接口。
- SQLite 持久化岗位数据，首次启动会从 `data/mock_jobs.json` 初始化演示数据。
- React + Vite + TypeScript 管理页面，支持关键词、地点、状态筛选。
- 规则匹配算法按技术关键词、学历/应届生友好度、薪资、地点和风险扣分生成评分。
- AI 分析模块基于轻量规则输出岗位理解、匹配分析和优化建议，后续可替换为大模型接口。
- 预留 AI 大模型分析接口位置，后续可替换规则算法。

## 项目结构

```text
JobPilot/
├─ backend/
│  ├─ app/
│  │  ├─ database.py       # SQLite 初始化与数据访问
│  │  ├─ ai_service.py     # OpenAI 岗位分析服务与规则回退
│  │  ├─ main.py           # FastAPI 入口与接口
│  │  ├─ matcher.py        # 规则匹配算法，预留 AI 分析入口
│  │  └─ schemas.py        # Pydantic 请求/响应模型
│  ├─ scripts/
│  │  └─ seed_db.py        # 从 JSON 初始化数据
│  └─ requirements.txt
├─ data/
│  └─ mock_jobs.json       # 演示岗位数据
├─ frontend/
│  ├─ src/
│  │  ├─ App.tsx
│  │  ├─ api.ts
│  │  ├─ main.tsx
│  │  ├─ styles.css
│  │  └─ types.ts
│  ├─ package.json
│  ├─ tsconfig.json
│  └─ vite.config.ts
├─ local_site/
│  └─ jobs.html            # 本地模拟招聘页面
└─ rpa/
   └─ scrape_local_jobs.py # Playwright 采集脚本
```

## 后端启动

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
python -m playwright install chromium
uvicorn app.main:app --reload --port 8000
```

接口文档：`http://localhost:8000/docs`

## 配置 OpenAI API

JobPilot 会从环境变量读取 OpenAI 密钥：

```powershell
$env:OPENAI_API_KEY="你的 OpenAI API Key"
```

可选配置模型，默认使用 `gpt-4.1-mini`：

```powershell
$env:OPENAI_MODEL="gpt-4.1-mini"
```

如果没有配置 `OPENAI_API_KEY`，系统会自动回退到本地规则版 `ai_analyze`，后端不会因此报错。

## 测试 AI 分析接口

先启动后端：

```bash
cd backend
.venv\Scripts\activate
uvicorn app.main:app --reload --port 8000
```

再请求岗位分析接口：

```powershell
Invoke-RestMethod `
  -Method POST `
  -Uri http://localhost:8000/api/jobs/1/analyze `
  -ContentType "application/json" `
  -Body "{}"
```

返回结果会包含 `ai_analysis.summary`、`ai_analysis.match`、`ai_analysis.suggestion` 和 `ai_analysis.risk`。

## 运行 RPA 采集

在项目根目录执行：

```bash
python rpa/scrape_local_jobs.py
```

脚本会打开 `local_site/jobs.html`，用 Playwright 采集岗位卡片并写入 `backend/jobpilot.sqlite3`。

## 前端启动

```bash
cd frontend
npm install
npm run dev
```

默认访问：`http://localhost:5173`

## 匹配评分规则

- 技术关键词匹配：40 分
- 学历和应届生友好度：20 分
- 薪资匹配：15 分
- 地点匹配：15 分
- 岗位风险扣分：最多扣 20 分

默认候选人画像位于 `backend/app/matcher.py`，前端也会使用接口返回的分析结果。

## 后续扩展方向

- 接入真实招聘网站前，增加登录态隔离、频率限制、robots 和服务条款检查。
- 将规则匹配替换为 AI Agent 工作流：简历解析、岗位 JD 摘要、匹配理由生成、风险识别。
- 增加简历版本管理和投递记录时间线。
- 支持多渠道数据源，如 CSV、邮件、招聘网站开放 API。
- 加入任务队列，让 RPA 采集、AI 分析和通知异步执行。
