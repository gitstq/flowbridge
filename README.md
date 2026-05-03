# 🪶 FlowBridge

<p align="center">
  <strong>Lightweight MCP Bridge for n8n Workflow Automation</strong><br>
  <em>轻量级 n8n 工作流自动化 MCP 桥接引擎</em>
</p>

<p align="center">
  <a href="#-项目介绍">简体中文</a> · <a href="#-簡介">繁體中文</a> · <a href="#-introduction">English</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/TypeScript-5.8+-3178C6?style=flat-square&logo=typescript" alt="TypeScript">
  <img src="https://img.shields.io/badge/Node.js-18+-339933?style=flat-square&logo=node.js" alt="Node.js">
  <img src="https://img.shields.io/badge/MCP-1.0-7B68EE?style=flat-square" alt="MCP">
  <img src="https://img.shields.io/badge/License-MIT-green?style=flat-square" alt="MIT">
  <img src="https://img.shields.io/badge/Tests-23%20Passed-brightgreen?style=flat-square" alt="Tests">
</p>

---

<a id="-项目介绍"></a>

## 🎉 项目介绍

**FlowBridge** 是一款轻量级的 MCP（Model Context Protocol）桥接引擎，专为 **n8n 工作流自动化平台** 设计。它让 AI 助手（Claude Desktop、Claude Code、Cursor、Windsurf 等）能够智能地理解、验证和管理 n8n 工作流。

### 💡 灵感来源

在 AI 辅助开发日益普及的今天，AI 助手在生成 n8n 工作流时经常因为不了解 n8n 的节点类型、属性要求和连接规则而产生错误配置。FlowBridge 通过 MCP 协议为 AI 助手提供完整的 n8n 节点知识库、工作流验证引擎和 API 管理能力，让 AI 真正"懂" n8n。

### ✨ 自研差异化亮点

- 🪶 **极致轻量** — 零外部数据库依赖，内置节点索引，单进程运行，启动仅需 1 秒
- 🌏 **中文优化** — 内置中英文双语节点描述，支持中文关键词搜索
- 🛡️ **智能验证** — 多层级工作流验证引擎，自动检测错误并提供中文修复建议
- 🔌 **即插即用** — 支持 Claude Desktop / Claude Code / Cursor / Windsurf 等主流 AI 客户端
- 📦 **完整 API 管理** — 无需打开 n8n 界面，通过 AI 直接管理工作流

---

## ✨ 核心特性

### 🔍 节点知识库
- 📚 **25+ 核心 n8n 节点** 完整注册，覆盖触发器、操作、逻辑、AI、通信、数据库等全品类
- 🔎 **双语模糊搜索** — 支持中英文混合查询，智能别名匹配（如搜索 "curl" 可找到 HTTP Request 节点）
- 📋 **紧凑模式** — `get_node_essentials` 仅返回关键字段，节省 80% Token 消耗
- 🏷️ **分类浏览** — 按类别筛选节点（trigger / action / logic / ai / database 等）

### 🛡️ 工作流验证引擎
- ✅ **多层级验证** — 结构检查 → 节点类型校验 → 必填属性检测 → 连接完整性 → 触发器检查
- 🧠 **智能纠错** — 基于 Levenshtein 距离的节点名纠错建议
- 🌏 **中文建议** — 所有验证结果均提供中文描述和修复建议
- ⚡ **快速模式** — `quickValidate` 仅检查关键错误，适合实时反馈

### 🔌 n8n API 管理
- 📋 **工作流 CRUD** — 创建、读取、更新、删除工作流
- 🚀 **远程执行** — 通过 AI 直接触发工作流执行
- 🟢 **激活/停用** — 一键切换工作流状态
- 📊 **执行历史** — 查看工作流执行记录和状态

---

## 🚀 快速开始

### 环境要求

- **Node.js** >= 18.0.0
- **n8n** 实例（可选，用于 API 管理功能）

### 安装

```bash
# 全局安装
npm install -g flowbridge

# 或使用 npx 直接运行（无需安装）
npx flowbridge
```

### 从源码构建

```bash
git clone https://github.com/gitstq/flowbridge.git
cd flowbridge
npm install
npm run build
```

### 配置 Claude Desktop

在 Claude Desktop 配置文件中添加：

```json
{
  "mcpServers": {
    "flowbridge": {
      "command": "npx",
      "args": ["flowbridge"]
    }
  }
}
```

### 配置 n8n API（可选）

```bash
export N8N_BASE_URL=http://localhost:5678
export N8N_API_KEY=your_n8n_api_key
```

> 💡 n8n API Key 获取方式：n8n 界面 → Settings → API → Generate API Key

---

## 📖 详细使用指南

### 在 Claude Desktop 中使用

配置完成后，你可以在 Claude Desktop 中直接对话：

```
👤 帮我搜索 n8n 中发送邮件的节点

🤖 [调用 search_nodes("发送邮件")]
   找到 1 个匹配节点：
   📌 Send Email (发送邮件)
   📦 Type: n8n-nodes-base.emailSend
   🏷️ Category: communication
   ✅ 必需属性: From Email, To Email, Subject, Message
```

```
👤 帮我验证这个工作流配置是否正确
{
  "name": "My Workflow",
  "nodes": [{"name": "Bad Node", "type": "n8n-nodes-base.typoNode", ...}]
}

🤖 [调用 validate_workflow]
   ❌ 未知的节点类型："n8n-nodes-base.typoNode"
   💡 您是否想使用"n8n-nodes-base.httpRequest"？
```

### 可用工具列表

| 工具名 | 功能说明 |
|--------|----------|
| `search_nodes` | 搜索 n8n 节点（支持中英文） |
| `get_node_details` | 获取节点完整详情 |
| `get_node_essentials` | 获取节点精简信息（省 Token） |
| `list_categories` | 列出所有节点分类 |
| `list_nodes_by_category` | 按分类列出节点 |
| `validate_workflow` | 完整工作流验证 |
| `n8n_test_connection` | 测试 n8n 连接 |
| `n8n_list_workflows` | 列出所有工作流 |
| `n8n_get_workflow` | 获取工作流详情 |
| `n8n_execute_workflow` | 执行工作流 |
| `n8n_activate_workflow` | 激活/停用工作流 |
| `n8n_list_executions` | 查看执行历史 |

---

## 💡 设计思路与迭代规划

### 设计理念

FlowBridge 遵循 **"轻量优先，渐进增强"** 的设计哲学：

1. **零依赖数据库** — 节点数据内置于代码中，无需 SQLite/Redis 等外部依赖
2. **Token 感知** — 提供 essentials 紧凑模式，最大限度减少 AI 上下文消耗
3. **双语原生** — 不是翻译，而是原生支持中英文，服务全球开发者
4. **渐进式功能** — 核心搜索/验证无需 n8n 连接，API 管理为可选增强

### 技术选型

- **TypeScript** — 类型安全，与 MCP SDK 和 n8n 生态完美兼容
- **MCP SDK** — Anthropic 官方标准协议，生态快速增长
- **Zod** — 运行时参数验证，确保工具调用安全
- **Vitest** — 高性能测试框架，23 个测试全覆盖

### 后续迭代计划

- [ ] 🔌 **扩展节点库** — 支持 100+ n8n 节点，覆盖社区节点
- [ ] 🔄 **工作流生成** — 基于自然语言描述自动生成完整工作流 JSON
- [ ] 📊 **工作流可视化** — 集成 Mermaid 图表生成工作流拓扑图
- [ ] 🏢 **多实例管理** — 支持同时管理多个 n8n 实例
- [ ] 🔗 **通用桥接** — 扩展支持 Zapier / Make / Activepieces 等平台

---

## 📦 打包与部署指南

### 作为 MCP Server 部署

```bash
# 构建
npm run build

# 直接运行
node dist/index.js

# 或通过 npx
npx flowbridge
```

### 配置不同 AI 客户端

**Claude Desktop** (`claude_desktop_config.json`):
```json
{
  "mcpServers": {
    "flowbridge": {
      "command": "npx",
      "args": ["flowbridge"]
    }
  }
}
```

**Claude Code** (`.claude/settings.json`):
```json
{
  "mcpServers": {
    "flowbridge": {
      "command": "npx",
      "args": ["flowbridge"]
    }
  }
}
```

**Cursor** (Settings → MCP):
```json
{
  "mcpServers": {
    "flowbridge": {
      "command": "npx",
      "args": ["flowbridge"]
    }
  }
}
```

### 环境变量说明

| 变量名 | 必需 | 默认值 | 说明 |
|--------|------|--------|------|
| `N8N_BASE_URL` | 否 | `http://localhost:5678` | n8n 实例地址 |
| `N8N_API_KEY` | 否 | - | n8n API 密钥 |
| `N8N_INSTANCE_NAME` | 否 | `default` | 实例名称（多实例时区分） |

---

## 🤝 贡献指南

欢迎社区贡献！请遵循以下规范：

1. **Fork** 本仓库
2. 创建特性分支：`git checkout -b feat/your-feature`
3. 提交更改：`git commit -m 'feat: 添加新功能'`
4. 推送分支：`git push origin feat/your-feature`
5. 提交 **Pull Request**

### 提交规范

遵循 Angular 提交规范：
- `feat:` 新增功能
- `fix:` 修复问题
- `docs:` 文档更新
- `refactor:` 代码重构
- `test:` 测试相关
- `chore:` 构建/工具链

### Issue 反馈

请使用 GitHub Issues 提交 Bug 报告或功能建议，尽量附上复现步骤。

---

## 📄 开源协议

本项目基于 [MIT License](LICENSE) 开源。

---

<a id="-簡介"></a>

## 🎉 簡介

**FlowBridge** 是一款輕量級的 MCP（Model Context Protocol）橋接引擎，專為 **n8n 工作流程自動化平台** 設計。它讓 AI 助手（Claude Desktop、Claude Code、Cursor、Windsurf 等）能夠智慧地理解、驗證和管理 n8n 工作流程。

### 💡 靈感來源

在 AI 輔助開發日益普及的今天，AI 助手在生成 n8n 工作流程時經常因為不了解 n8n 的節點類型、屬性要求和連接規則而產生錯誤配置。FlowBridge 透過 MCP 協議為 AI 助手提供完整的 n8n 節點知識庫、工作流程驗證引擎和 API 管理能力，讓 AI 真正「懂」n8n。

### ✨ 自研差異化亮點

- 🪶 **極致輕量** — 零外部資料庫依賴，內建節點索引，單進程運行，啟動僅需 1 秒
- 🌏 **中文優化** — 內建中英文雙語節點描述，支援中文關鍵字搜尋
- 🛡️ **智慧驗證** — 多層級工作流程驗證引擎，自動偵測錯誤並提供中文修復建議
- 🔌 **即插即用** — 支援 Claude Desktop / Claude Code / Cursor / Windsurf 等主流 AI 客戶端
- 📦 **完整 API 管理** — 無需開啟 n8n 介面，透過 AI 直接管理工作流程

---

## ✨ 核心特性

### 🔍 節點知識庫
- 📚 **25+ 核心 n8n 節點** 完整註冊，覆蓋觸發器、操作、邏輯、AI、通訊、資料庫等全品類
- 🔎 **雙語模糊搜尋** — 支援中英文混合查詢，智慧別名匹配
- 📋 **緊湊模式** — 僅回傳關鍵欄位，節省 80% Token 消耗
- 🏷️ **分類瀏覽** — 按類別篩選節點

### 🛡️ 工作流程驗證引擎
- ✅ **多層級驗證** — 結構檢查 → 節點類型校驗 → 必填屬性偵測 → 連接完整性 → 觸發器檢查
- 🧠 **智慧糾錯** — 基於 Levenshtein 距離的節點名糾錯建議
- 🌏 **中文建議** — 所有驗證結果均提供中文描述和修復建議
- ⚡ **快速模式** — 僅檢查關鍵錯誤，適合即時回饋

### 🔌 n8n API 管理
- 📋 **工作流程 CRUD** — 建立、讀取、更新、刪除工作流程
- 🚀 **遠端執行** — 透過 AI 直接觸發工作流程執行
- 🟢 **啟用/停用** — 一鍵切換工作流程狀態
- 📊 **執行歷史** — 查看工作流程執行記錄和狀態

---

## 🚀 快速開始

### 環境要求

- **Node.js** >= 18.0.0
- **n8n** 實例（可選，用於 API 管理功能）

### 安裝

```bash
# 全域安裝
npm install -g flowbridge

# 或使用 npx 直接運行（無需安裝）
npx flowbridge
```

### 從原始碼建構

```bash
git clone https://github.com/gitstq/flowbridge.git
cd flowbridge
npm install
npm run build
```

### 配置 Claude Desktop

在 Claude Desktop 設定檔中新增：

```json
{
  "mcpServers": {
    "flowbridge": {
      "command": "npx",
      "args": ["flowbridge"]
    }
  }
}
```

### 配置 n8n API（可選）

```bash
export N8N_BASE_URL=http://localhost:5678
export N8N_API_KEY=your_n8n_api_key
```

---

## 📖 詳細使用指南

### 在 Claude Desktop 中使用

```
👤 幫我搜尋 n8n 中發送郵件的節點

🤖 [呼叫 search_nodes("發送郵件")]
   找到 1 個匹配節點：
   📌 Send Email (發送郵件)
   📦 Type: n8n-nodes-base.emailSend
   🏷️ Category: communication
   ✅ 必需屬性: From Email, To Email, Subject, Message
```

### 可用工具列表

| 工具名 | 功能說明 |
|--------|----------|
| `search_nodes` | 搜尋 n8n 節點（支援中英文） |
| `get_node_details` | 取得節點完整詳情 |
| `get_node_essentials` | 取得節點精簡資訊（省 Token） |
| `list_categories` | 列出所有節點分類 |
| `list_nodes_by_category` | 按分類列出節點 |
| `validate_workflow` | 完整工作流程驗證 |
| `n8n_test_connection` | 測試 n8n 連接 |
| `n8n_list_workflows` | 列出所有工作流程 |
| `n8n_get_workflow` | 取得工作流程詳情 |
| `n8n_execute_workflow` | 執行工作流程 |
| `n8n_activate_workflow` | 啟用/停用工作流程 |
| `n8n_list_executions` | 查看執行歷史 |

---

## 💡 設計思路與迭代規劃

### 設計理念

FlowBridge 遵循 **「輕量優先，漸進增強」** 的設計哲學：

1. **零依賴資料庫** — 節點資料內建於程式碼中，無需 SQLite/Redis 等外部依賴
2. **Token 感知** — 提供精簡模式，最大限度減少 AI 上下文消耗
3. **雙語原生** — 原生支援中英文，服務全球開發者
4. **漸進式功能** — 核心搜尋/驗證無需 n8n 連接，API 管理為可選增強

### 後續迭代計畫

- [ ] 🔌 **擴展節點庫** — 支援 100+ n8n 節點，覆蓋社群節點
- [ ] 🔄 **工作流程生成** — 基於自然語言描述自動生成完整工作流程 JSON
- [ ] 📊 **工作流程視覺化** — 整合 Mermaid 圖表生成工作流程拓撲圖
- [ ] 🏢 **多實例管理** — 支援同時管理多個 n8n 實例
- [ ] 🔗 **通用橋接** — 擴展支援 Zapier / Make / Activepieces 等平台

---

## 📦 打包與部署指南

### 作為 MCP Server 部署

```bash
# 建構
npm run build

# 直接運行
node dist/index.js

# 或透過 npx
npx flowbridge
```

### 環境變數說明

| 變數名 | 必需 | 預設值 | 說明 |
|--------|------|--------|------|
| `N8N_BASE_URL` | 否 | `http://localhost:5678` | n8n 實例位址 |
| `N8N_API_KEY` | 否 | - | n8n API 金鑰 |
| `N8N_INSTANCE_NAME` | 否 | `default` | 實例名稱 |

---

## 🤝 貢獻指南

歡迎社群貢獻！請遵循以下規範：

1. **Fork** 本倉庫
2. 建立特性分支：`git checkout -b feat/your-feature`
3. 提交變更：`git commit -m 'feat: 新增功能'`
4. 推送分支：`git push origin feat/your-feature`
5. 提交 **Pull Request**

### 提交規範

遵循 Angular 提交規範：
- `feat:` 新增功能
- `fix:` 修復問題
- `docs:` 文件更新
- `refactor:` 程式碼重構
- `test:` 測試相關
- `chore:` 建構/工具鏈

---

## 📄 開源協議

本專案基於 [MIT License](LICENSE) 開源。

---

<a id="-introduction"></a>

## 🎉 Introduction

**FlowBridge** is a lightweight MCP (Model Context Protocol) bridge engine designed for the **n8n workflow automation platform**. It enables AI assistants (Claude Desktop, Claude Code, Cursor, Windsurf, etc.) to intelligently understand, validate, and manage n8n workflows.

### 💡 Inspiration

As AI-assisted development becomes mainstream, AI assistants often generate incorrect n8n workflow configurations because they lack understanding of n8n node types, property requirements, and connection rules. FlowBridge provides AI assistants with a complete n8n node knowledge base, workflow validation engine, and API management capabilities through the MCP protocol — making AI truly "understand" n8n.

### ✨ Key Differentiators

- 🪶 **Ultra Lightweight** — Zero external database dependencies, built-in node index, single-process, starts in ~1 second
- 🌏 **Bilingual Optimized** — Built-in Chinese & English node descriptions, supports bilingual keyword search
- 🛡️ **Smart Validation** — Multi-level workflow validation engine with auto-detection and bilingual fix suggestions
- 🔌 **Plug & Play** — Compatible with Claude Desktop / Claude Code / Cursor / Windsurf and more
- 📦 **Full API Management** — Manage workflows directly from AI without opening the n8n UI

---

## ✨ Core Features

### 🔍 Node Knowledge Base
- 📚 **25+ core n8n nodes** fully registered, covering triggers, actions, logic, AI, communication, databases, and more
- 🔎 **Bilingual fuzzy search** — Supports mixed Chinese/English queries with intelligent alias matching
- 📋 **Compact mode** — `get_node_essentials` returns only key fields, saving ~80% token consumption
- 🏷️ **Category browsing** — Filter nodes by category (trigger / action / logic / ai / database, etc.)

### 🛡️ Workflow Validation Engine
- ✅ **Multi-level validation** — Structure check → Node type verification → Required property detection → Connection integrity → Trigger check
- 🧠 **Smart error correction** — Levenshtein distance-based node name correction suggestions
- 🌏 **Bilingual suggestions** — All validation results include both English and Chinese descriptions and fix suggestions
- ⚡ **Quick mode** — `quickValidate` checks only critical errors for real-time feedback

### 🔌 n8n API Management
- 📋 **Workflow CRUD** — Create, read, update, delete workflows
- 🚀 **Remote execution** — Trigger workflow execution directly from AI
- 🟢 **Activate/Deactivate** — Toggle workflow status with one click
- 📊 **Execution history** — View workflow execution records and status

---

## 🚀 Quick Start

### Requirements

- **Node.js** >= 18.0.0
- **n8n** instance (optional, for API management features)

### Installation

```bash
# Global install
npm install -g flowbridge

# Or run directly with npx (no install needed)
npx flowbridge
```

### Build from Source

```bash
git clone https://github.com/gitstq/flowbridge.git
cd flowbridge
npm install
npm run build
```

### Configure Claude Desktop

Add to your Claude Desktop config file:

```json
{
  "mcpServers": {
    "flowbridge": {
      "command": "npx",
      "args": ["flowbridge"]
    }
  }
}
```

### Configure n8n API (Optional)

```bash
export N8N_BASE_URL=http://localhost:5678
export N8N_API_KEY=your_n8n_api_key
```

> 💡 How to get n8n API Key: n8n UI → Settings → API → Generate API Key

---

## 📖 Usage Guide

### Using in Claude Desktop

After configuration, you can chat directly in Claude Desktop:

```
👤 Help me find the n8n node for sending emails

🤖 [Calls search_nodes("send email")]
   Found 1 matching node:
   📌 Send Email (发送邮件)
   📦 Type: n8n-nodes-base.emailSend
   🏷️ Category: communication
   ✅ Required properties: From Email, To Email, Subject, Message
```

```
👤 Validate this workflow for me
{
  "name": "My Workflow",
  "nodes": [{"name": "Bad Node", "type": "n8n-nodes-base.typoNode", ...}]
}

🤖 [Calls validate_workflow]
   ❌ Unknown node type: "n8n-nodes-base.typoNode"
   💡 Did you mean "n8n-nodes-base.httpRequest"?
```

### Available Tools

| Tool | Description |
|------|-------------|
| `search_nodes` | Search n8n nodes (bilingual) |
| `get_node_details` | Get full node details |
| `get_node_essentials` | Get compact node info (token-saving) |
| `list_categories` | List all node categories |
| `list_nodes_by_category` | List nodes by category |
| `validate_workflow` | Full workflow validation |
| `n8n_test_connection` | Test n8n connection |
| `n8n_list_workflows` | List all workflows |
| `n8n_get_workflow` | Get workflow details |
| `n8n_execute_workflow` | Execute a workflow |
| `n8n_activate_workflow` | Activate/deactivate workflow |
| `n8n_list_executions` | View execution history |

---

## 💡 Design Philosophy & Roadmap

### Design Principles

FlowBridge follows a **"Lightweight First, Progressive Enhancement"** philosophy:

1. **Zero External Dependencies** — Node data is embedded in code, no SQLite/Redis needed
2. **Token Aware** — Compact mode minimizes AI context consumption
3. **Bilingual Native** — Natively supports both Chinese and English
4. **Progressive Features** — Core search/validation works without n8n connection; API management is optional

### Tech Stack

- **TypeScript** — Type-safe, fully compatible with MCP SDK and n8n ecosystem
- **MCP SDK** — Anthropic's official standard protocol with rapidly growing ecosystem
- **Zod** — Runtime parameter validation for safe tool calls
- **Vitest** — High-performance test framework, 23 tests with full coverage

### Roadmap

- [ ] 🔌 **Extended Node Library** — Support 100+ n8n nodes including community nodes
- [ ] 🔄 **Workflow Generation** — Auto-generate complete workflow JSON from natural language
- [ ] 📊 **Workflow Visualization** — Mermaid diagram generation for workflow topology
- [ ] 🏢 **Multi-Instance Management** — Manage multiple n8n instances simultaneously
- [ ] 🔗 **Universal Bridge** — Extend support to Zapier / Make / Activepieces

---

## 📦 Packaging & Deployment

### Deploy as MCP Server

```bash
# Build
npm run build

# Run directly
node dist/index.js

# Or via npx
npx flowbridge
```

### Configure Different AI Clients

**Claude Desktop** (`claude_desktop_config.json`):
```json
{
  "mcpServers": {
    "flowbridge": {
      "command": "npx",
      "args": ["flowbridge"]
    }
  }
}
```

**Claude Code** (`.claude/settings.json`):
```json
{
  "mcpServers": {
    "flowbridge": {
      "command": "npx",
      "args": ["flowbridge"]
    }
  }
}
```

**Cursor** (Settings → MCP):
```json
{
  "mcpServers": {
    "flowbridge": {
      "command": "npx",
      "args": ["flowbridge"]
    }
  }
}
```

### Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `N8N_BASE_URL` | No | `http://localhost:5678` | n8n instance URL |
| `N8N_API_KEY` | No | - | n8n API key |
| `N8N_INSTANCE_NAME` | No | `default` | Instance name (for multi-instance) |

---

## 🤝 Contributing

Contributions are welcome! Please follow these guidelines:

1. **Fork** this repository
2. Create a feature branch: `git checkout -b feat/your-feature`
3. Commit your changes: `git commit -m 'feat: add new feature'`
4. Push to the branch: `git push origin feat/your-feature`
5. Submit a **Pull Request**

### Commit Convention

Follow the Angular commit convention:
- `feat:` New feature
- `fix:` Bug fix
- `docs:` Documentation update
- `refactor:` Code refactoring
- `test:` Test related
- `chore:` Build/tooling

### Issue Reporting

Please use GitHub Issues for bug reports or feature requests. Include reproduction steps when possible.

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).
