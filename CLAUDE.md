# libtv 项目配置 - CLAUDE.md

> ⚠️ 本文件由 Claude Code 自动读取，修改后无需重启会话

## 📦 项目概述
- 项目名称：libtv
- 项目路径：D:\claude\libtv
- 创建时间：2026-04
- 主要用途：[请补充项目描述]

## 🛠️ 技术栈
- 语言：[如：TypeScript 5.0+]
- 框架：[如：React 18 / Vue 3]
- 构建工具：[如：Vite / Webpack]
- 包管理：[如：pnpm / npm]
- 数据库：[如：PostgreSQL / MongoDB]

## 📁 目录结构说明
libtv/
├── src/
│   ├── components/    # UI组件
│   ├── utils/         # 工具函数
│   ├── api/           # API请求封装
│   └── types/         # TypeScript类型定义
├── tests/             # 测试文件
├── docs/              # 项目文档
├── CLAUDE.md          # ← 本配置文件
└── package.json

## ⚡ 常用命令（按场景分类）

### 开发启动
```bash
# 开发服务器（热重载）
npm run dev

# 类型检查（开发中实时）
npm run typecheck -- --watch
# 生产构建
npm run build

# 构建预览
npm run preview

# 部署到测试环境
npm run deploy:staging
# 完整检查流程（提交前必跑）
npm run lint && npm run typecheck && npm test

# 仅运行单个测试（性能优化）
npm test -- --testNamePattern="用户登录"

# 生成测试覆盖率报告
npm run test:coverage
# 创建功能分支（规范：feature/功能名-日期）
git checkout -b feature/user-auth-20260430

# 提交规范：type(scope): description
git commit -m "feat(auth): 添加JWT令牌刷新逻辑"
代码风格规范

### 必须遵守
- ✅ 使用 **ES模块** (`import/export`)，禁用 CommonJS (`require`)
- ✅ 优先使用**解构导入**：`import { foo } from 'bar'`
- ✅ 函数组件使用 **TypeScript 严格模式**，禁止 `any`
- ✅ 组件文件名：`PascalCase.tsx`，工具函数：`camelCase.ts`
- ✅ 所有公共函数必须添加 **JSDoc注释**（中文描述）

### 推荐实践
- 🎯 组件逻辑 > 200行时拆分子组件
- 🎯 API调用统一封装在 `src/api/`，禁止组件内直接fetch
- 🎯 状态管理优先使用 `Context + useReducer`，复杂场景用 Zustand

## 🧪 测试规范

### 基本要求
- 新功能必须包含单元测试（覆盖率 > 80%）
- 关键业务逻辑必须有集成测试
- Mock数据统一放在 `tests/mocks/`

### 测试命令速查
```bash
# 运行所有测试
npm test

# 运行指定文件测试
npm test -- src/utils/auth.test.ts

# 调试模式（不退出）
npm test -- --watch
 重要提醒 🔴
> **每次宣称任务完成时，必须提供：**
> 1. ✅ 相关代码文件链接（如：`src/auth/login.ts#L45`）
> 2. ✅ 测试通过截图或日志片段
> 3. ✅ 手动验证步骤说明

## 🧠 已安装 Skills（D:\claude\skills\）

> 以下 skills 已安装到 `D:\claude\skills\`，在 Claude Code 中输入对应斜杠命令即可激活。

### 写网页 / UI 设计
| 命令 | 来源 | 用途 |
|---|---|---|
| `/ui-ux-pro-max` | ui-ux-pro-max-skill | ⭐ **写网页首选** — 67 种 UI 风格、161 配色、57 字体搭配、99 UX 规则 |
| `/frontend-design` | anthropics/skills | 官方前端设计规范 skill |
| `/canvas-design` | anthropics/skills | Canvas/图形设计 |

### 工程方法 & 代码质量
| 命令 | 来源 | 用途 |
|---|---|---|
| `/superpowers` | obra/superpowers | 5 步工程法：脑暴→计划→实现→测试→审查 |
| `/grill-me` | mattpocock/skills | **编码前必用** — AI 追问细节，对齐需求再动手 |
| `/grill-with-docs` | mattpocock/skills | 同上 + 生成领域文档和 ADR |
| `/tdd` | mattpocock/skills | 红绿重构 TDD 循环 |
| `/diagnose` | mattpocock/skills | 系统性 bug 诊断 |
| `/to-prd` | mattpocock/skills | 对话内容 → PRD → GitHub Issue |
| `/improve-codebase-architecture` | mattpocock/skills | 拯救混乱架构 |
| `/zoom-out` | mattpocock/skills | 从全局视角理解代码 |

### 提效工具
| 命令 | 来源 | 用途 |
|---|---|---|
| `/caveman` | mattpocock/skills | 🪨 **省 token ~75%** — 极简沟通模式 |
| `/to-issues` | mattpocock/skills | 把计划拆成可认领的 GitHub Issues |
| `/triage` | mattpocock/skills | 状态机式 issue 分类管理 |

### 文档 & 办公
| 命令 | 来源 | 用途 |
|---|---|---|
| `/docx` | anthropics/skills | 生成 Word 文档 |
| `/pdf` | anthropics/skills | 生成/填写 PDF |
| `/pptx` | anthropics/skills | 生成 PPT 演示文稿 |
| `/xlsx` | anthropics/skills | 生成 Excel 表格 |

### AI / API 开发
| 命令 | 来源 | 用途 |
|---|---|---|
| `/claude-api` | anthropics/skills | Claude API 集成参考 (Python/TS/Go/Java) |
| `/mcp-builder` | anthropics/skills | 构建 MCP 服务器 |

> 💡 **提示**: 写页面/组件前先跑 `/ui-ux-pro-max` 出设计系统，开工前跑 `/grill-me` 对齐需求，写代码时跑 `/tdd` 保质量。

## 🔄 会话管理技巧

### 防止上下文溢出
- 长对话中使用 `/compact` 手动压缩历史
- 任务切换前使用 `/clear` 清理无关上下文
- 复杂任务拆分为子任务，用 `# 任务1: ...` 标记

### 快速修正方向
- 按 `Esc` 暂停当前操作
- 按 `Esc`×2 回退到历史节点
- 不满意代码时说："回滚到上次代码版本"
其他记忆项
- 用户偏好：代码注释使用**中文**，提交消息使用**英文**
- 优先使用 `pnpm` 而非 `npm`（如已安装）
- 遇到权限问题时，先用 `git status` 检查文件状态

### 💡 CLAUDE.md 使用技巧

```powershell
# 1. 让Claude自动生成初始版（新手推荐）
cd D:\claude\libtv
claude
# 在交互界面输入：
/init

# 2. 对话中实时添加规则（按#键）
# 在Claude对话中输入：
# 所有新增组件必须包含PropTypes验证
# 数据库连接超时设置为30秒

# 3. 查看当前加载的上下文
/status

