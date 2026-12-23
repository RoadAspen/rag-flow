# 开发进度

采用**渐进式开发 + 前后端同步开发 + 按业务模块迭代**的方式，每完成一个阶段，都有一个可以独立运行、演示和验证的版本。

# 一、整体技术架构

## 1. 技术选型

你目前的技术选型已经比较完善了，我建议补充以下几个技术组件。

| 分类       | 技术选型           | 用途                     | 引入时间 |
| ---------- | ------------------ | ------------------------ | -------- |
| Monorepo   | pnpm workspace     | 多项目管理               | 初期     |
| 前端框架   | React + TypeScript | 前端开发                 | 初期     |
| 构建工具   | Vite               | 开发及构建               | 初期     |
| UI 框架    | shadcn/ui          | UI 组件                  | 初期     |
| CSS        | Tailwind CSS       | 样式管理                 | 初期     |
| 状态管理   | Zustand            | 客户端状态管理           | 初期     |
| 路由       | React Router       | 页面路由                 | 初期     |
| 请求管理   | TanStack Query     | 服务端数据缓存及请求管理 | 初期     |
| 表单管理   | React Hook Form    | 表单处理                 | 初期     |
| 数据校验   | Zod                | 前后端数据校验           | 初期     |
| 后端框架   | NestJS             | 服务端开发               | 初期     |
| ORM        | Prisma             | 数据库操作               | 初期     |
| 数据库     | PostgreSQL         | 业务数据存储             | 初期     |
| 向量数据库 | pgvector           | 向量存储及检索           | 初期部署 |
| 接口文档   | Swagger            | 接口调试和文档           | 初期     |
| 容器化     | Docker Compose     | 本地环境管理             | 初期     |
| 任务队列   | BullMQ + Redis     | 异步文档处理             | 中期     |
| 文件存储   | 本地磁盘 / MinIO   | 原始文档存储             | 中期     |
| 大模型接入 | OpenAI 兼容 API    | LLM、Embedding           | 中期     |
| 实时响应   | SSE                | 流式问答                 | 后期     |
| 工具调用   | MCP                | 外部工具扩展             | 远期     |

### 两个建议

**① 暂时不引入 Turborepo。**

你当前只有两个应用和少量共享包，pnpm workspace 足以支撑前期开发。等后续出现构建缓存、任务依赖管理等实际需求，再考虑引入。

**② 暂时不引入 LangChain、LlamaIndex。**

考虑到你的学习目标，我建议第一版自己实现文档解析、分块、向量化、检索、上下文组装和模型调用，理解完整的 RAG 工作原理，后续再评估框架能够解决哪些问题。

---

# 二、Monorepo 项目结构规划

结合我们之前讨论的 Monorepo 结构，我建议初期保持简单。

```text
ragflow/
├── apps/
│   ├── web/                     # React 前端
│   │   ├── src/
│   │   │   ├── api/
│   │   │   ├── components/
│   │   │   │   └── ui/          # shadcn/ui
│   │   │   ├── features/        # 业务模块
│   │   │   ├── layouts/
│   │   │   ├── hooks/
│   │   │   ├── router/
│   │   │   ├── stores/
│   │   │   └── lib/
│   │   └── package.json
│   │
│   └── backend/                 # NestJS 后端
│       ├── prisma/
│       │   ├── schema.prisma
│       │   └── migrations/
│       ├── src/
│       │   ├── common/
│       │   ├── config/
│       │   ├── database/
│       │   └── modules/
│       └── package.json
│
├── packages/
│   └── contracts/               # 前后端共享数据契约
│       ├── src/
│       └── package.json
│
├── docs/                        # 项目文档
├── docker-compose.yml
├── pnpm-workspace.yaml
├── package.json
├── .gitignore
├── AGENTS.md
└── README.md
```

初期只有三个主要项目。

| 项目                 | 职责                            |
| -------------------- | ------------------------------- |
| `@ragflow/web`       | 前端页面及交互                  |
| `@ragflow/backend`   | 业务逻辑、数据库、AI 服务       |
| `@ragflow/contracts` | 共享 Zod Schema、请求及响应类型 |

之前你提到的以下几个包，暂时都可以不创建。

- `@ragflow/eslint-config`
- `@ragflow/jest-config`
- `@ragflow/tsconfig`
- `@ragflow/tailwind-config`
- `@ragflow/ui`
- `@ragflow/utils`

等出现真实的复用需求之后，再逐渐抽离。

例如，目前只有一个前端应用，shadcn/ui 直接放在 `apps/web` 内部即可。

---

# 三、前后端如何同步开发

这是我认为整个项目中最值得提前规划的部分。

## 1. 充分利用 Monorepo 共享数据契约

```mermaid
flowchart TD
    A["packages/contracts"] --> B["Zod Schema"]
    B --> C["TypeScript 类型推导"]
    B --> D["前端表单校验"]
    B --> E["后端请求校验"]
    C --> F["React"]
    C --> G["NestJS"]
    D --> F
    E --> G
    F -->|HTTP API| G
    G --> H["Prisma"]
    H --> I["PostgreSQL + pgvector"]
```

例如创建知识库时，需要以下字段。

| 字段             | 类型   | 校验规则         |
| ---------------- | ------ | ---------------- |
| name             | string | 必填，最多 60 字 |
| description      | string | 最多 300 字      |
| embeddingModelId | string | 后续引入         |

你只需要在 `packages/contracts` 中定义一次 Zod Schema。

前端和后端分别使用这份 Schema。

- 前端进行表单校验。
- 后端进行请求参数校验。
- TypeScript 自动推导类型。
- 前后端共享 API 数据结构。

Prisma 的数据库模型保留在后端，避免数据库内部字段直接暴露给前端。

这也是你使用全栈 TypeScript + Monorepo 的一大优势。

## 2. 每个业务功能的开发顺序

后续所有业务模块，都遵循同一套开发流程。

```mermaid
flowchart TD
    A["确定业务需求及 UI 原型"] --> B["设计数据库模型"]
    B --> C["定义共享数据契约"]
    C --> D["开发 NestJS 接口"]
    C --> E["开发 React 页面"]
    D --> F["前后端联调"]
    E --> F
    F --> G["异常处理及功能测试"]
    G --> H["提交代码并更新文档"]
    H --> I["进入下一个业务模块"]
```

例如开发知识库管理功能，就同时完成数据库、接口、页面、数据校验、异常处理，再进入文档管理模块。

这样可以避免前端原型全部开发完成后，后端接口设计发生变化，导致大量返工。

---

# 四、整体开发路线

我建议把整个项目拆分为 **10 个阶段**。

```mermaid
flowchart TD
    A["Phase 0 · 工程初始化"] --> B["Phase 1 · 前端基础框架"]
    B --> C["Phase 2 · 知识库管理"]
    C --> D["Phase 3 · 模型管理"]
    D --> E["Phase 4 · 文档管理"]
    E --> F["Phase 5 · 文档解析与分块"]
    F --> G["Phase 6 · 向量化与索引"]
    G --> H["Phase 7 · 检索测试"]
    H --> I["Phase 8 · RAG 智能问答"]
    I --> J["Phase 9 · 工程优化与评估"]

    style A fill:#e0e7ff,stroke:#6366f1
    style B fill:#e0e7ff,stroke:#6366f1
    style C fill:#e0e7ff,stroke:#6366f1
    style D fill:#dbeafe,stroke:#3b82f6
    style E fill:#dbeafe,stroke:#3b82f6
    style F fill:#dcfce7,stroke:#16a34a
    style G fill:#dcfce7,stroke:#16a34a
    style H fill:#dcfce7,stroke:#16a34a
    style I fill:#fef3c7,stroke:#d97706
    style J fill:#fef3c7,stroke:#d97706
```

| 阶段     | 开发内容       |  预计时间 | 核心学习目标          |
| -------- | -------------- | --------: | --------------------- |
| Phase 0  | 工程初始化     |      1 周 | Monorepo 工程化       |
| Phase 1  | 前端基础框架   |      1 周 | 前端架构              |
| Phase 2  | 知识库管理     |      1 周 | 全栈协同开发          |
| Phase 3  | 模型管理       |      1 周 | 大模型 API 接入       |
| Phase 4  | 文档管理       |      1 周 | 文件存储、上传        |
| Phase 5  | 文档解析与分块 |      2 周 | RAG 数据处理          |
| Phase 6  | 向量化与索引   |      2 周 | Embedding、向量数据库 |
| Phase 7  | 检索测试       |      2 周 | 召回、排序、检索优化  |
| Phase 8  | RAG 智能问答   |      2 周 | 上下文、Prompt、SSE   |
| Phase 9  | 工程优化与评估 |      2 周 | 性能、稳定性、评估    |
| **合计** |                | **15 周** | **约 120～150 小时**  |

按照你之前提到的每周 8～10 小时学习时间，预计需要 **3～4 个月**。这是个人开发的初步估算，后续可以根据实际进度调整。

---

# 五、各阶段详细开发计划

## Phase 0：工程初始化

**目标：建立一个能够同时运行前后端的 Monorepo 工程。**

### 开发任务

- [ ] 初始化 Git 代码仓库。
- [ ] 初始化 pnpm workspace。
- [ ] 创建 React + Vite + TypeScript 项目。
- [ ] 创建 NestJS 项目。
- [ ] 创建 contracts 共享包。
- [ ] 配置 ESLint、Prettier。
- [ ] 配置环境变量管理。
- [ ] 配置 Docker Compose。
- [ ] 部署 PostgreSQL + pgvector。
- [ ] 初始化 Prisma。
- [ ] 配置 Vite API 代理。
- [ ] 配置 Zod 请求校验。
- [ ] 配置 Swagger。
- [ ] 实现健康检查接口。
- [ ] 编写 README 和 AGENTS.md。

### 预期启动方式

| 命令               | 用途               |
| ------------------ | ------------------ |
| `pnpm dev`         | 同时启动前后端     |
| `pnpm dev:web`     | 单独启动前端       |
| `pnpm dev:backend` | 单独启动后端       |
| `pnpm db:up`       | 启动数据库         |
| `pnpm db:generate` | 生成 Prisma Client |
| `pnpm db:migrate`  | 执行数据库迁移     |
| `pnpm build`       | 构建整个项目       |
| `pnpm lint`        | 代码检查           |

### 验收标准

浏览器访问前端页面，能够通过后端接口获得以下信息。

- 后端服务运行正常。
- PostgreSQL 连接正常。
- pgvector 扩展可用。
- 前后端能够正常使用共享包。

**这个阶段不开发任何实际业务功能。**

---

## Phase 1：前端基础框架

**目标：根据之前设计的 Figma 原型，搭建统一的页面框架。**

### 开发任务

- [ ] 安装及配置 Tailwind CSS。
- [ ] 初始化 shadcn/ui。
- [ ] 配置全局颜色、字体、圆角、间距。
- [ ] 配置 React Router。
- [ ] 实现侧边导航栏。
- [ ] 实现顶部导航栏。
- [ ] 实现页面内容区域。
- [ ] 封装 HTTP 请求方法。
- [ ] 配置 TanStack Query。
- [ ] 配置 Zustand。
- [ ] 实现 Loading、Empty、Error 状态。
- [ ] 实现全局消息提示。
- [ ] 实现统一异常处理。

### 前端状态管理职责

这一点需要提前区分清楚。

| 数据           | 管理方式        |
| -------------- | --------------- |
| 侧边栏展开状态 | Zustand         |
| 主题设置       | Zustand         |
| 全局界面偏好   | Zustand         |
| 知识库列表     | TanStack Query  |
| 文档列表       | TanStack Query  |
| 模型列表       | TanStack Query  |
| 表单数据       | React Hook Form |
| 当前知识库 ID  | URL 路由参数    |
| 单个弹窗开关   | useState        |

避免将所有数据都放入 Zustand，后续维护会轻松很多。

### 验收标准

完成项目整体布局，可以切换不同业务页面，具备统一的视觉风格和交互规范。

---

## Phase 2：知识库管理

**目标：完成第一个真正意义上的全栈业务模块。**

这是整个项目最重要的基础阶段，后续模块都可以参考它的开发规范。

### 数据库

初期只设计一张核心业务表。

**KnowledgeBase**

| 字段        | 说明       |
| ----------- | ---------- |
| id          | 主键       |
| name        | 知识库名称 |
| description | 知识库描述 |
| createdAt   | 创建时间   |
| updatedAt   | 更新时间   |

### 后端接口

| 请求方式 | 接口                       | 功能       |
| -------- | -------------------------- | ---------- |
| GET      | `/api/knowledge-bases`     | 查询列表   |
| GET      | `/api/knowledge-bases/:id` | 查询详情   |
| POST     | `/api/knowledge-bases`     | 创建知识库 |
| PATCH    | `/api/knowledge-bases/:id` | 编辑知识库 |
| DELETE   | `/api/knowledge-bases/:id` | 删除知识库 |

### 前端功能

- [ ] 知识库卡片列表。
- [ ] 创建知识库弹窗。
- [ ] 编辑知识库。
- [ ] 删除知识库及二次确认。
- [ ] 搜索知识库。
- [ ] 进入知识库详情。
- [ ] 空数据展示。
- [ ] 表单校验。
- [ ] 操作成功及失败提示。

### 验收标准

能够完成一次完整的创建、查询、编辑、删除操作，刷新页面后数据正确保留。

完成这个阶段，就可以发布第一个版本。

**v0.1.0 —— 知识库管理系统**

---

## Phase 3：模型管理

**目标：建立统一的大模型调用能力。**

建议在文档向量化之前完成模型管理，因为后续需要使用 Embedding 模型。

### 模型类型

| 类型      | 用途                     |
| --------- | ------------------------ |
| LLM       | 文本生成、问答           |
| Embedding | 文本向量化               |
| Rerank    | 检索结果重排序，后续实现 |

### 开发任务

- [ ] 新增模型供应商。
- [ ] 配置 API Base URL。
- [ ] 配置 API Key。
- [ ] 配置模型名称。
- [ ] 配置模型类型。
- [ ] 测试模型连接。
- [ ] 测试文本生成。
- [ ] 测试 Embedding。
- [ ] 获取并记录向量维度。
- [ ] 知识库关联 Embedding 模型。

初期只实现 OpenAI 兼容协议，后续根据需要扩展其他供应商。

API Key 由服务端管理，前端只显示脱敏信息。

### 重点学习

- LLM API 调用原理。
- Token 和上下文窗口。
- Embedding 向量维度。
- 模型供应商适配。
- 超时、重试及异常处理。

---

## Phase 4：文档管理

**目标：实现知识库内部的文件管理。**

### 数据库

新增 `Document` 表。

### 开发任务

- [ ] 文件上传。
- [ ] 拖拽上传。
- [ ] 批量上传。
- [ ] 文档列表。
- [ ] 文档搜索。
- [ ] 文档下载。
- [ ] 文档删除。
- [ ] 文档状态展示。
- [ ] 文件大小及格式校验。
- [ ] 重复文件检测。

### 文件格式支持顺序

| 优先级 | 格式         | 原因                 |
| ------ | ------------ | -------------------- |
| P0     | TXT          | 最容易验证处理流程   |
| P0     | Markdown     | 结构清晰，适合知识库 |
| P1     | PDF          | 实际业务使用频率高   |
| P1     | DOCX         | 企业文档常见格式     |
| P2     | Excel        | 涉及表格结构处理     |
| P2     | 图片、扫描件 | 涉及 OCR             |

第一版使用本地磁盘存储，预留文件存储接口。

### 验收标准

用户可以进入某个知识库上传文件，查看文档信息并管理原始文件。

**v0.2.0 —— 文档管理系统**

---

## Phase 5：文档解析与分块

**目标：正式进入 RAG 核心技术的学习。**

从这个阶段开始，项目逐渐具备 AI 应用的核心能力。

```mermaid
flowchart TD
    A["上传原始文档"] --> B["文档解析 Parser"]
    B --> C["文本清洗 Cleaner"]
    C --> D["文本分块 Chunker"]
    D --> E["提取元数据"]
    E --> F["保存 Chunk"]
    F --> G["前端分块预览"]
```

### 开发任务

- [ ] 提取文档正文。
- [ ] 清理多余空格及换行。
- [ ] 实现固定长度分块。
- [ ] 实现重叠分块。
- [ ] 实现递归分块。
- [ ] 实现 Markdown 标题分块。
- [ ] 配置 Chunk Size。
- [ ] 配置 Chunk Overlap。
- [ ] 分块结果预览。
- [ ] 手动编辑分块。
- [ ] 重新分块。
- [ ] 保存分块元数据。

### 新增数据库表

`Chunk`

| 字段       | 说明               |
| ---------- | ------------------ |
| id         | 分块 ID            |
| documentId | 所属文档           |
| content    | 分块内容           |
| chunkIndex | 分块顺序           |
| tokenCount | Token 数量         |
| metadata   | 页码、标题、来源等 |
| createdAt  | 创建时间           |

### 重点学习

这一阶段建议你亲自做几个实验。

选择同一份文档，分别采用以下参数进行分块。

| 方案 |  Chunk Size | Overlap |
| ---- | ----------: | ------: |
| A    |  256 tokens |      32 |
| B    |  512 tokens |      64 |
| C    | 1024 tokens |     128 |

观察不同分块策略对语义完整性、分块数量以及后续检索效果的影响。

这会成为你以后面试 RAG 工程师时非常有价值的实践经验。

---

## Phase 6：向量化与索引

**目标：实现文档从普通文本到可检索向量的转换。**

```mermaid
flowchart TD
    A["文档分块 Chunk"] --> B["批量读取"]
    B --> C["Embedding API"]
    C --> D["生成向量"]
    D --> E["校验向量维度"]
    E --> F["写入 pgvector"]
    F --> G["更新文档索引状态"]
```

### 开发任务

- [ ] 封装 Embedding Service。
- [ ] 批量向量化。
- [ ] 向量维度校验。
- [ ] 向量写入 PostgreSQL。
- [ ] 向量删除。
- [ ] 向量重新生成。
- [ ] 文档索引状态管理。
- [ ] 引入 BullMQ + Redis。
- [ ] 异步任务处理。
- [ ] 失败重试。
- [ ] 任务进度展示。
- [ ] 学习及验证 HNSW 索引。

pgvector 相关操作建议单独封装在 `VectorRepository` 中，根据所选 Prisma 版本使用对应的向量扩展或参数化 SQL，避免向量操作散落在业务代码中。

### 文档处理状态

```mermaid
stateDiagram-v2
    [*] --> Uploaded
    Uploaded --> Parsing
    Parsing --> Chunking
    Chunking --> Embedding
    Embedding --> Ready
    Parsing --> Failed
    Chunking --> Failed
    Embedding --> Failed
    Failed --> Parsing : 重新处理
    Ready --> Parsing : 重新索引
```

### 验收标准

上传一份文档后，系统可以自动完成解析、分块、向量化及存储，前端能够查看处理进度和结果。

**v0.3.0 —— 文档向量化系统**

---

## Phase 7：检索测试

**目标：实现一个能够独立验证检索质量的模块。**

我建议你把这个模块作为整个项目的核心亮点之一。

### 第一阶段：基础检索

- [ ] 输入问题。
- [ ] 问题向量化。
- [ ] 向量相似度检索。
- [ ] Top K 配置。
- [ ] 相似度阈值配置。
- [ ] 展示召回结果。
- [ ] 展示相似度分数。
- [ ] 展示原始文档来源。
- [ ] 展示检索耗时。

### 第二阶段：高级检索

- [ ] 关键词检索。
- [ ] 混合检索 Hybrid Search。
- [ ] RRF 融合排序。
- [ ] Rerank 模型重排序。
- [ ] 元数据过滤。
- [ ] 查询改写 Query Rewrite。

```mermaid
flowchart TD
    A["用户问题"] --> B["向量检索"]
    A --> C["关键词检索"]
    B --> D["RRF 融合排序"]
    C --> D
    D --> E["Rerank 重排序"]
    E --> F["Top K 检索结果"]
    F --> G["结果展示与质量评估"]
```

### 验收标准

用户输入一个问题，可以清晰地看到系统为什么召回这些文本、来自哪份文档、相似度是多少，以及不同参数对结果的影响。

**v0.4.0 —— 知识检索系统**

---

## Phase 8：RAG 智能问答

**目标：完成整个 RAG 问答流程。**

```mermaid
flowchart TD
    A["用户提问"] --> B["查询处理"]
    B --> C["知识库检索"]
    C --> D["召回与重排序"]
    D --> E["组装上下文"]
    E --> F["构建 Prompt"]
    F --> G["调用大语言模型"]
    G --> H["SSE 流式输出"]
    H --> I["答案及引用来源"]
    I --> J["保存会话历史"]
```

### 开发任务

- [ ] 创建聊天会话。
- [ ] 管理聊天历史。
- [ ] 选择知识库。
- [ ] 选择 LLM 模型。
- [ ] 配置 System Prompt。
- [ ] 上下文组装。
- [ ] Token 预算管理。
- [ ] SSE 流式输出。
- [ ] Markdown 渲染。
- [ ] 引用来源展示。
- [ ] 点击引用查看原文。
- [ ] 停止生成。
- [ ] 重新生成。
- [ ] 无相关知识时拒答。
- [ ] 多轮对话。

### 验收标准

上传一份新的业务文档后，用户能够基于文档内容进行问答，并且可以追溯回答中引用的原始内容。

**v1.0.0 —— 完整 RAG 知识库系统**

---

## Phase 9：工程优化与 RAG 评估

**目标：让项目具备体现工程能力和技术深度的条件。**

### 1. RAG 评估

建立一套包含 30～50 个问题的初始评估数据集。

| 评估指标         | 评估内容                 |
| ---------------- | ------------------------ |
| Recall@K         | 正确内容是否被召回       |
| Precision@K      | 召回结果中相关内容的比例 |
| MRR              | 正确内容的排名是否靠前   |
| Faithfulness     | 回答是否忠于检索内容     |
| Answer Relevance | 回答是否切合问题         |
| Latency          | 整体响应耗时             |
| Token Usage      | 模型调用成本             |

通过实验对比不同方案。

- 不同分块策略。
- 不同 Embedding 模型。
- 不同 Top K 参数。
- 向量检索与混合检索。
- 使用 Rerank 前后的效果。
- 不同 Prompt 模板。

### 2. 工程化优化

- [ ] 日志管理。
- [ ] 请求链路追踪。
- [ ] 接口异常处理。
- [ ] 模型调用记录。
- [ ] Token 消耗统计。
- [ ] Redis 缓存。
- [ ] 并发控制。
- [ ] 任务幂等性。
- [ ] 单元测试。
- [ ] 集成测试。
- [ ] Docker 部署。
- [ ] 内网部署文档。
- [ ] 用户认证及知识库权限隔离，在开放多人访问前完成。

---

# 六、数据库演进计划

不要在项目初始化时就把所有数据库表设计完成。

按照业务模块逐步增加。

| 开发阶段 | 新增数据表        | 用途           |
| -------- | ----------------- | -------------- |
| Phase 0  | 暂无业务表        | 验证数据库连接 |
| Phase 2  | KnowledgeBase     | 知识库         |
| Phase 3  | ModelProvider     | 模型供应商     |
| Phase 3  | Model             | 模型配置       |
| Phase 4  | Document          | 文档           |
| Phase 5  | Chunk             | 文档分块       |
| Phase 6  | Embedding         | 向量数据       |
| Phase 6  | IndexTask         | 索引任务记录   |
| Phase 7  | RetrievalLog      | 检索日志       |
| Phase 8  | Conversation      | 会话           |
| Phase 8  | Message           | 消息           |
| Phase 8  | Citation          | 引用来源       |
| Phase 9  | EvaluationDataset | 评估数据集     |
| Phase 9  | EvaluationResult  | 评估结果       |

最终核心数据关系大致如下。

```mermaid
erDiagram
    ModelProvider ||--o{ Model : provides
    Model ||--o{ KnowledgeBase : embeds
    KnowledgeBase ||--o{ Document : contains
    Document ||--o{ Chunk : contains
    Chunk ||--o{ Embedding : generates
    Document ||--o{ IndexTask : processes
    KnowledgeBase ||--o{ RetrievalLog : records
    KnowledgeBase ||--o{ Conversation : supports
    Conversation ||--o{ Message : contains
    Message ||--o{ Citation : references
    Chunk ||--o{ Citation : source
```

这里按照第一版单用户、单会话关联一个知识库的方式规划，后续再扩展多知识库检索和多用户权限。

---

# 七、每周开发时间安排

考虑到你目前有工作，也需要照顾孩子，不适合每天投入大量精力，建议维持每周 8～10 小时的节奏。

| 时间     | 开发内容                   |   时长 |
| -------- | -------------------------- | -----: |
| 周一     | 需求分析、技术方案         |     1h |
| 周二     | 数据库设计、共享契约       |     1h |
| 周三     | 后端开发                   |     1h |
| 周四     | 前端开发                   |     1h |
| 周五     | 休息                       |      — |
| 周六     | 核心功能开发、前后端联调   |     3h |
| 周日     | 测试、复盘、文档、Git 提交 |     2h |
| **合计** |                            | **9h** |

每周保持一个明确的交付目标。

---

# 八、第一周应该具体做什么

目前你只需要关注 Phase 0。

| 天数  | 任务                                         | 完成标志                    |
| ----- | -------------------------------------------- | --------------------------- |
| Day 1 | 初始化 Git、pnpm workspace                   | 根目录能够管理子项目        |
| Day 2 | 初始化 React、Vite、TS、Tailwind CSS         | 前端正常运行                |
| Day 3 | 初始化 NestJS、Swagger                       | 后端正常运行                |
| Day 4 | 创建 contracts 共享包，配置 Zod              | 前后端能够引用同一份 Schema |
| Day 5 | 休息                                         | —                           |
| Day 6 | Docker Compose、PostgreSQL、pgvector、Prisma | 数据库连接成功              |
| Day 7 | 前后端联调、健康检查、完善文档               | 根目录一条命令启动前后端    |

第一周结束时，你应该能够回答下面几个问题。

- pnpm workspace 是如何管理多个项目的？
- `workspace:*` 是如何关联本地依赖的？
- 共享包修改后，前后端如何感知变化？
- Zod 如何同时实现运行时校验和静态类型推导？
- NestJS 如何连接 PostgreSQL？
- Prisma Schema 和 Migration 的关系是什么？
- pgvector 与 PostgreSQL 的关系是什么？
- Vite 如何将请求代理到 NestJS？

这些问题理解清楚，再进入下一阶段。

---

# 九、从你转型 AI 工程师的角度，我的建议

你本身已经具备 React、TypeScript、NestJS、Prisma、PostgreSQL 的开发经验，也实践过 pgvector 和 MCP。

因此，我建议你在整个项目中合理分配精力。

| 技术领域               | 建议精力占比 |
| ---------------------- | -----------: |
| 前端 UI 实现           |          15% |
| 后端业务开发           |          15% |
| 工程架构及部署         |          10% |
| 文档解析与分块         |          15% |
| Embedding 与向量数据库 |          15% |
| 检索与重排序           |          15% |
| RAG 问答与评估         |          15% |

尤其是之前我们已经通过 Figma 完成了大部分 UI 原型设计，没有必要再花费大量时间反复调整页面细节。

**这个项目最值得投入精力的部分，是 Phase 5～Phase 9。**

等 RAG Flow v1.0 完成之后，再基于现有架构逐渐扩展 Agent 能力。

```mermaid
flowchart TD
    A["RAG Flow v1.0"] --> B["知识库问答"]
    B --> C["Function Calling"]
    C --> D["MCP Client"]
    D --> E["Agent 工具选择"]
    E --> F["Agent Memory"]
    F --> G["多步骤任务编排"]
    G --> H["Agent 评估与可观测性"]
```

这样，一个项目就可以贯穿你从全栈开发工程师到 AI 应用开发工程师，再到 Agent 工程师的学习过程。

现阶段，暂时不考虑 MCP、Agent、微服务、多租户、复杂权限体系等功能。

**按照版本逐步迭代，先完成一个小而完整的知识库管理系统，再逐渐赋予它 AI 能力。**
