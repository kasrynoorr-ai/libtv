# LibTV 架构文档

## 总览：8 层架构及逻辑关系

```
┌─────────────────────────────────────────────────────────────────────┐
│                       第8层: API / 后端                              │
│  /api/generate/*  /api/projects/*  /api/skill/*  /api/admin/*       │
│  /api/ollama  /api/models  /api/assets                               │
│  packages/ai-sdk  packages/shared-types                              │
└───────────────────────────┬─────────────────────────────────────────┘
                            │  fetch() / HTTP
┌───────────────────────────▼─────────────────────────────────────────┐
│                     第7层: 工具面板                                   │
│  ToolboxPanel  LightingPanel  AngleViewPanel  AssetLibrary           │
│  BottomTimeline  SlashCommandMenu (TipTap 扩展)                      │
└───────────────────────────┬─────────────────────────────────────────┘
                            │  Props / Store subscriptions
┌───────────────────────────▼─────────────────────────────────────────┐
│                   第6层: 布局系统 (Layout)                             │
│                                                                      │
│  ┌─────────────┐  ┌──────────────────────┐  ┌────────────────────┐  │
│  │ LeftSidebar  │  │     InfiniteCanvas   │  │RightPropertyPanel │  │
│  │ (fixed,      │  │  (flex-1 main area)  │  │ (w-[320px],       │  │
│  │  w-[256px])  │  │                      │  │  node selected)    │  │
│  └─────────────┘  └──────────────────────┘  └────────────────────┘  │
│                                                                      │
│  ┌──────────────────────────────────────────────────────────────┐   │
│  │   BottomStatusBar (zoom, 坐标)                                 │   │
│  └──────────────────────────────────────────────────────────────┘   │
│                                                                      │
│  ┌──────────────────────────────────────────────────────────────┐   │
│  │   TopToolbar (save, share, undo/redo, admin link)             │   │
│  └──────────────────────────────────────────────────────────────┘   │
└───────────────────────────┬─────────────────────────────────────────┘
                            │  Store 读取
┌───────────────────────────▼─────────────────────────────────────────┐
│                   第5层: Hooks (应用状态)                              │
│                                                                      │
│               ┌──────────────────────────────┐                       │
│               │     useCanvasStore           │                       │
│               │  (Zustand + immer)           │                       │
│               │  所有状态的单一数据源           │                       │
│               └──────┬──────┬───────┬───────┘                       │
│                      │      │       │                                 │
│        ┌─────────────┘      │       └─────────────┐                   │
│        ▼                    ▼                     ▼                   │
│  ┌────────────┐  ┌─────────────────┐  ┌──────────────────────┐       │
│  │Node Ops    │  │Edge Ops         │  │Connection            │       │
│  │CRUD 封装   │  │CRUD + 端口数学   │  │拖拽连线状态机         │       │
│  │            │  │                 │  │start→update→end      │       │
│  └────────────┘  └─────────────────┘  └──────────────────────┘       │
│                                                                      │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌──────────────┐  │
│  │Image Gen   │  │Video Gen   │  │Text Gen    │  │Audio Gen     │  │
│  └───────┬────┘  └──────┬─────┘  └──────┬─────┘  └──────┬───────┘  │
│          │              │               │               │           │
│          └──────────────┴───────┬───────┴───────────────┘           │
│                                 ▼                                   │
│                    ┌──────────────────────┐                         │
│                    │   lib/generation.ts   │                         │
│                    │   generate() 统一入口  │                         │
│                    └──────────┬───────────┘                         │
│                               │  fetch POST /api/generate           │
└───────────────────────────────┼─────────────────────────────────────┘
                                │
┌───────────────────────────────▼─────────────────────────────────────┐
│                   第4层: 边系统 (Edge System)                          │
│                                                                      │
│  用户操作层:                                                          │
│  PortHandle (right) ──mousedown──► useCanvasStore.startConnection()  │
│  PortHandle (left)  ──mouseup────► useCanvasStore.completeConnection()│
│  InfiniteCanvas: mousemove ─────► useCanvasStore.updateConnectionEnd()│
│                                                                      │
│  渲染层:                                                              │
│  ConnectionLine (拖拽预览虚线)           EdgeRenderer (已连接边)      │
│       │                                       │                      │
│       │  读取: connectionStart,               │  读取: edges, nodes   │
│       │  connectionEnd, isConnecting          │  渲染: SVG贝塞尔曲线   │
│       ▼                                       ▼                      │
│  ┌──────────┐                          ┌──────────────┐              │
│  │ 虚线 + 动画 │                          │ 三层渲染:      │              │
│  │ 端点圆点   │                          │ 1. 隐形宽点击层 │              │
│  └──────────┘                          │ 2. 实线视觉层  │              │
│                                        │ 3. 虚线流动动画 │              │
│  ConnectionContextMenu                  └──────────────┘              │
│  (点击空白画布→选择节点类型→                                            │
│   创建节点+自动连线)                                                   │
└───────────────────────────┬─────────────────────────────────────────┘
                            │  Store 读取 / Props
┌───────────────────────────▼─────────────────────────────────────────┐
│                     第3层: 节点系统 (Node System)                      │
│                                                                      │
│           ┌──────────────── NodeRenderer ──────────────────┐         │
│           │     读取: nodes  →  按 type 分发到对应组件        │         │
│           │     暴露: window.__canvasViewport               │         │
│           └──────┬──────┬──────┬──────┬──────┬────────────┘         │
│                  │      │      │      │      │                        │
│     ┌────────────┘      │      │      │      └────────────┐           │
│     ▼                   ▼      ▼      ▼                   ▼           │
│  TextNode          ImageNode  VideoNode AudioNode     ScriptNode      │
│  ┌───────┐        ┌────────┐ ┌──────┐ ┌───────┐     ┌──────────┐    │
│  │内容    │        │图片预览│ │视频  │ │音频   │     │Tab界面:   │    │
│  │textarea│        │URL输入 │ │播放器 │ │播放器  │     │Editor    │    │
│  │        │        │浮动工具│ │URL   │ │URL    │     │Outline   │    │
│  │        │        │栏     │ │时长  │ │       │     │Creative  │    │
│  └───────┘        └────────┘ └──────┘ └───────┘     └──────────┘    │
│                                                                      │
│  每个节点通用底部:                                                     │
│  ┌─────────────────────────────────────────────────────────────┐     │
│  │               NodeActionBar                                  │     │
│  │  提示词输入框 [+ 生成按钮]                                    │     │
│  │  模型选择 | 比例(图/视频) | 翻译 | 高级 | 批量(1-4)            │     │
│  │  高级面板: 创造性滑块 + 模型参数                               │     │
│  │  结果显示: 文本/图片/视频/音频                                 │     │
│  └─────────────────────────────────────────────────────────────┘     │
│                                                                      │
│  每个节点两侧:                                                        │
│  PortHandle (left)  ── 输入端口 (接收连接)                             │
│  PortHandle (right) ── 输出端口 (发起连接)                             │
│      颜色编码: text=紫色, image=蓝色, video=粉色,                      │
│                audio=绿色, script=橙色, composite=青色                 │
└───────────────────────────┬─────────────────────────────────────────┘
                            │  Props (node data)
┌───────────────────────────▼─────────────────────────────────────────┐
│              第2层: 画布核心 (Canvas Core)                             │
│                                                                      │
│  ┌──────────────────────────────────────────────┐                    │
│  │              InfiniteCanvas                   │                    │
│  │  (组件编排 + 事件处理 + Viewport管理)           │                    │
│  │                                               │                    │
│  │  事件: wheel→缩放, space+拖拽→平移,           │                    │
│  │        click→选中/显示菜单, mousemove→连线预览   │                    │
│  │                                               │                    │
│  │  ┌──────────┐  ┌─────────┐  ┌───────────┐   │                    │
│  │  │GridBack- │  │MiniMap  │  │变换层      │   │                    │
│  │  │ground    │  │只读缩略图 │  │translate+ │   │                    │
│  │  │Canvas 2D │  │160x120  │  │scale      │   │                    │
│  │  │网格绘制   │  │右下角    │  │    ↓       │   │                    │
│  │  └──────────┘  └─────────┘  │EdgeRenderer│   │                    │
│  │                             │ConnectionLn│   │                    │
│  │                             │NodeRenderer│   │                    │
│  │                             └───────────┘   │                    │
│  └──────────────────────────────────────────────┘                    │
│         ↕  Store ↕                                                   │
│  ┌──────────────────────┐  ┌──────────────────────┐                  │
│  │  lib/coordinates.ts  │  │   types/canvas.ts     │                  │
│  │  screenToCanvas()    │  │   CanvasNode           │                  │
│  │  canvasToScreen()    │  │   CanvasEdge            │                  │
│  │  getGridSpacing()    │  │   CanvasState            │                  │
│  │  clampZoom()         │  │   NodeType              │                  │
│  └──────────────────────┘  └──────────────────────┘                  │
└───────────────────────────┬─────────────────────────────────────────┘
                            │  Import / Config
┌───────────────────────────▼─────────────────────────────────────────┐
│                   第1层: 基础设施 (Infrastructure)                     │
│                                                                      │
│  ┌──────────┐    ┌───────────┐    ┌──────────────┐                   │
│  │package   │←───│ tsconfig  │←───│ tailwind     │                   │
│  │.json     │    │ .json     │    │ .config       │                   │
│  └──────────┘    └───────────┘    └──────────────┘                   │
│       ↓                                                              │
│  ┌──────────┐    ┌──────────────┐    ┌────────────────────┐          │
│  │pnpm-     │←───│ apps/web     │    │ packages/          │          │
│  │workspace │    │ (Next.js 14) │    │ ├─ ai-sdk          │          │
│  │.yaml     │    │              │    │ └─ shared-types    │          │
│  └──────────┘    └──────────────┘    └────────────────────┘          │
│                                                                      │
│  关键配置映射:                                                        │
│  globals.css  ──► 主题: zinc-950 bg, violet-500/cyan-500 accent     │
│  layout.tsx   ──► 根布局: Inter 字体, 暗色模式                          │
│  types/canvas ──► NodeType, CanvasNode, CanvasEdge, CanvasState       │
│  types/models ──► AIModel, AVAILABLE_MODELS (30+ 个模型)              │
│  types/nodes  ──► ScriptNodeData, ImageNodeData, VideoNodeData        │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 第1层: 基础设施 (Infrastructure)

### 项目结构

```
libtv/
├── package.json                  # Monorepo 根
├── pnpm-workspace.yaml           # 工作区配置
├── apps/web/                     # Next.js 14 App Router
│   ├── app/                      # App Router pages + API routes
│   │   ├── layout.tsx            # 根布局 (Inter 字体, 暗色模式)
│   │   ├── page.tsx              # 首页: <AppShell><InfiniteCanvas /></AppShell>
│   │   ├── globals.css           # 全局样式 (zinc-950, violet-500/cyan-500)
│   │   ├── dashboard/page.tsx    # 管理后台页面
│   │   ├── projects/page.tsx     # 项目列表
│   │   └── api/*                 # 17 个 API 路由
│   ├── components/
│   │   ├── layout/               # AppShell, TopToolbar, LeftSidebar, BottomStatusBar
│   │   ├── canvas/               # InfiniteCanvas, NodeRenderer, EdgeRenderer, etc.
│   │   ├── nodes/                # TextNode, ImageNode, VideoNode, etc.
│   │   ├── panels/               # RightPropertyPanel, ToolboxPanel, AssetLibrary
│   │   ├── dashboard/            # OllamaPanel, ApiKeyManager, etc.
│   │   ├── models/               # ModelSelector
│   │   ├── modals/               # ShareModal, OutpaintModal
│   │   ├── tools/                # LightingPanel, AngleViewPanel
│   │   └── ui/                   # shadcn/ui 基础组件
│   ├── hooks/                    # 11 个自定义 hooks
│   ├── types/                    # canvas.ts, nodes.ts, models.ts
│   ├── lib/                      # coordinates.ts, generation.ts, utils.ts
│   └── templates/                # shortDrama.json, viralVideo.json
├── packages/
│   ├── ai-sdk/                   # AIClient (mock, kling providers)
│   └── shared-types/             # 跨包类型定义
```

## 第2层: 画布核心 (Canvas Core)

### 数据流

```
用户输入 (滚轮/拖拽/点击)
       │
       ▼
InfiniteCanvas (事件处理器)
       │
       ├── handleWheel
       │       └── clampZoom → setViewport({x, y, zoom})
       │
       ├── handleMouseDown (space 或中键)
       │       └── isPanning = true
       │
       ├── handleMouseMove
       │       └── isPanning → setViewport
       │       └── isConnecting → screenToCanvas → updateConnectionEnd
       │
       └── handleCanvasClick
               └── isConnecting → 显示 ConnectionContextMenu
               └── 否则 → selectNode(null)
```

### 组件依赖

```
InfiniteCanvas
├── useCanvasStore (读取: viewport, nodes, edges, isConnecting, connectionStart)
├── GridBackground (props: viewport, width, height)
│   └── lib/coordinates (getGridSpacing)
├── MiniMap (props: viewport, nodes, containerWidth, containerHeight)
├── 变换层 (translate + scale 容器)
│   ├── EdgeRenderer (读取: useCanvasStore: edges, nodes)
│   ├── ConnectionLine (读取: useCanvasStore: isConnecting, connectionStart, connectionEnd)
│   ├── NodeRenderer (读取: useCanvasStore: nodes, selectedNodeId)
│   └── PortHandle (props: nodeId, handleId, position, type)
└── ConnectionContextMenu (props: position, sourceNodeName, onSelect)
```

## 第3层: 节点系统 (Node System)

### 节点类型和渲染

```
NodeRenderer
├── type === 'text'            → TextNode (280×360)
│   ├── textarea (内容编辑)
│   ├── NodeActionBar
│   ├── PortHandle (left: {type}-input, right: {type}-output)
├── type === 'image'           → ImageNode (320×420)
│   ├── 图片预览 / URL输入
│   ├── 浮动工具栏 (upscale, outpaint)
│   ├── OutpaintModal
│   ├── NodeActionBar
│   ├── PortHandle
├── type === 'video'           → VideoNode (320×380)
│   ├── video 播放器 / URL输入 / 时长选择
│   ├── NodeActionBar
│   ├── PortHandle
├── type === 'audio'           → AudioNode (280×280)
│   ├── audio 播放器 / URL输入
│   ├── NodeActionBar
│   ├── PortHandle
├── type === 'script'          → ScriptNode (480×480)
│   ├── TabBar (Editor | Outline | Creative)
│   ├── ScriptEditor (TipTap)
│   │   └── SlashCommandMenu (TipTap 扩展)
│   ├── ScriptOutline (场景树)
│   ├── CreativeView (情绪板)
│   ├── ScenePreview (场景卡片)
│   ├── NodeActionBar
│   ├── PortHandle
└── type === 'video_composite' → VideoCompositeNode (360×320) [占位]
```

### NodeActionBar (节点底部生成栏)

```
每个节点通用底部:
┌─────────────────────────────────────────────┐
│ 提示词 textarea [auto-resize]   [▶ 生成按钮]  │
│ [模型 v] [比例 v] [翻译] [高级] [-] 2 [+]    │
└─────────────────────────────────────────────┘
     ↓ 点击生成
lib/generation.ts::generate()
     ↓
POST /api/generate
     ↓
返回 → 更新 nodeData → 显示结果
```

## 第4层: 边系统 (Edge System)

### 连线工作流 (状态机)

```
空闲状态 (isConnecting=false)
    │
    ├── PortHandle (right) onMouseDown
    │   └── store.startConnection(nodeId, handleId)
    │       └── isConnecting = true
    │           connectionStart = {nodeId, handleId}
    │
    ▼
连线中状态 (isConnecting=true)
    │
    ├── InfiniteCanvas onMouseMove (全局)
    │   └── screenToCanvas → store.updateConnectionEnd(x, y)
    │       └── ConnectionLine 重新渲染 (虚线从源到鼠标)
    │
    ├── PortHandle (left) onMouseUp
    │   └── store.completeConnection(targetNodeId, targetHandleId)
    │       ├── 验证: 非自身 / 非重复
    │       ├── store.addEdge({source, sourceHandle, target, targetHandle})
    │       └── store.endConnection()
    │
    ├── InfiniteCanvas onClick (空白区域)
    │   └── 显示 ConnectionContextMenu
    │       └── 选择节点类型 → handleContextMenuSelect(type)
    │           ├── store.addNode(type, position)
    │           ├── store.addEdge({source, sourceHandle, target, targetHandle})
    │           ├── store.endConnection()
    │           └── store.selectNode(newNode.id)
    │
    └── Escape 键
        └── store.endConnection()
```

### EdgeRenderer 渲染结构

```
每个边三层渲染:
1. <path strokeWidth={16} stroke="transparent" />   ← 隐形点击区域
2. <path strokeWidth={2} stroke={edgeColor} />      ← 可见实线
3. <path strokeWidth={1.5} stroke={edgeColor}       ← 虚线流动动画
         strokeDasharray="4 6" className="animate-dash" />

贝塞尔曲线:
  M sx,sy
  C sx+offset,sy,  tx-offset,ty,  tx,ty
  offset = clamp(dx * 0.45, 40, 150)

颜色映射:
  text=violet-500, image=blue-500, video=pink-500
  audio=green-500, script=orange-500, composite=cyan-500
```

## 第5层: Hooks (应用状态)

### Store 中心架构

```
                    ┌─────────────────────┐
                    │   useCanvasStore     │
                    │   Zustand + immer    │
                    │                      │
                    │   状态:               │
                    │   ├── viewport       │
                    │   ├── nodes[]        │
                    │   ├── edges[]        │
                    │   ├── selectedNodeId │
                    │   ├── selectedEdgeId │
                    │   ├── isConnecting   │
                    │   ├── connectionStart│
                    │   └── connectionEnd  │
                    │                      │
                    │   操作:               │
                    │   ├── CRUD: addNode  │
                    │   │   deleteNode     │
                    │   │   duplicateNode  │
                    │   ├── 选择: select   │
                    │   ├── 连线: start    │
                    │   │   update, end,   │
                    │   │   complete       │
                    │   └── Viewport: set  │
                    └─────────────────────┘
                         ↕ 读取/写入
    ┌───────────┬───────────┬───────────┬───────────┐
    │useNodeOps │useEdgeOps │useConnect │useProject │
    │CRUD 封装  │CRUD+端口  │连线状态机  │Persistence│
    └───────────┴───────────┴───────────┴───────────┘
                                        │ localStorage
    ┌───────────┬───────────┬───────────┘
    │useImgGen  │useVidGen  │useTxtGen  │useAudGen
    └─────┬─────┴─────┬─────┴─────┬─────┘
          │           │           │
          └───────────┼───────────┘
                      ▼
            lib/generation.ts
            generate() → POST /api/generate
```

### Hook 关系表

| Hook | 读取 Store | 写入 Store | 外部依赖 |
|------|-----------|-----------|---------|
| useNodeOperations | nodes, viewport | addNode, deleteNode, duplicateNode, selectNode, updateNodePosition, updateNodeData | 无 |
| useEdgeOperations | edges, nodes | addEdge, deleteEdge, selectEdge | 无 |
| useConnection | isConnecting, connectionStart, connectionEnd | startConnection, updateConnectionEnd, endConnection, completeConnection | 无 |
| useImageGeneration | (无) | updateNodeData | useCanvasStore.getState |
| useVideoGeneration | (无) | updateNodeData | useCanvasStore.getState |
| useImageOperations | (无) | updateNodeData | uuid |
| useTextGeneration | (无) | updateNodeData | lib/generation |
| useAudioGeneration | (无) | updateNodeData | lib/generation |
| useKeyboardShortcuts | (配置驱动) | deleteNode, deleteEdge, duplicateNode, selectNode | 无 |
| useProjectPersistence | nodes, edges, viewport | (无) | localStorage |

## 第6层: 布局 (Layout)

### AppShell 渲染树

```
<AppShell>
├── <TopToolbar />
│   ├── Logo + 项目名
│   ├── "LibTV Skills" 按钮
│   ├── Undo / Redo (未实现)
│   ├── Save (localStorage)
│   ├── Share (base64 URL)
│   ├── Dashboard 链接
│   └── Avatar
│
├── <main> (flex-1, ml-[280px], pt-16, pb-12)
│   └── <InfiniteCanvas />
│
├── <RightPropertyPanel isOpen={rightPanelOpen} />
│   ├── 选中节点时: 属性编辑 + AI 生成控制
│   └── 未选中: 快捷键参考
│
├── <BottomStatusBar />
│   ├── 色彩按钮
│   ├── 缩放控制 (-, %, +, 适应画布)
│   └── 坐标显示
│
└── <LeftSidebar /> (fixed 定位, w-[256px])
    ├── 节点面板 (文本 | 图片 | 视频 | 视频合成 | 音频 | 脚本)
    │   └── 每个展开显示模型配置
    ├── 添加资源 (上传 | 从图库选择)
    └── 快速链接 (Dashboard | Workflow | History | Help)
```

### 布局尺寸

```
┌─────────────────────────────────────────────────┐
│  TopToolbar (h-16, z-50)                        │
├────────┬──────────────────────────┬──────────────┤
│        │                          │              │
│ Left   │   InfiniteCanvas         │  Right       │
│ Sidebar│   (flex-1)               │  Property    │
│ (fixed │                          │  Panel       │
│  left, │                          │  (w-[320px]  │
│  w-[256│                          │  toggle)     │
│  px])  │                          │              │
│        │                          │              │
├────────┴──────────────────────────┴──────────────┤
│  BottomStatusBar (h-12)                          │
└─────────────────────────────────────────────────┘
```

## 第7层: 工具面板 (Tools)

| 工具 | 状态 | 位置 | 功能 |
|------|------|------|------|
| ToolboxPanel | 已创建 | panels/ | 工具箱容器 |
| LightingPanel | 已创建 (骨架) | tools/ | 26 种光照控制 |
| AngleViewPanel | 已创建 (骨架) | tools/ | 15 种角度控制 |
| AssetLibrary | 已创建 (骨架) | panels/ | 资源库管理 |
| BottomTimeline | 已创建 (骨架) | panels/ | 时间线编辑 |
| SlashCommandMenu | 已实现 | nodes/extensions/ | TipTap 斜杠命令 |

> **注意**: LightingPanel, AngleViewPanel, AssetLibrary, BottomTimeline 目前已创建但功能为骨架/占位状态。ToolboxPanel 和 BottomTimeline 未集成到主布局中。

## 第8层: API / 后端

### API 路由表

| 路由 | 方法 | 功能 | 状态 |
|------|------|------|------|
| `/api/generate` | POST | 统一生成代理 | 已实现 (mock) |
| `/api/generate/image` | POST | 图片生成 | 已实现 (mock) |
| `/api/generate/video` | POST | 视频生成 | 已实现 (mock) |
| `/api/generate/audio` | POST | 音频生成 | 已实现 (mock) |
| `/api/generate/status` | GET | 任务状态轮询 | 已实现 |
| `/api/generate/cancel` | POST | 取消任务 | 已实现 |
| `/api/generate/history` | GET | 生成历史 | 已实现 |
| `/api/projects` | GET/POST | 项目 CRUD | 已实现 |
| `/api/projects/[id]` | GET/PUT/DELETE | 单个项目操作 | 已实现 |
| `/api/projects/share` | POST | 分享项目 | 已实现 |
| `/api/skill/session` | POST | 创建 AI 技能会话 | 已实现 |
| `/api/skill/message` | POST | AI 技能对话 | 已实现 |
| `/api/skill/progress` | GET | 技能进度轮询 | 已实现 |
| `/api/assets` | GET | 资源库 | 已实现 |
| `/api/models` | GET | 模型列表 | 已实现 |
| `/api/admin/providers` | GET/POST | 提供商管理 | 已实现 |
| `/api/ollama` | GET/POST/DELETE | Ollama 本地模型 | 已实现 |

### packages

| 包 | 文件 | 功能 | 状态 |
|----|------|------|------|
| packages/ai-sdk | src/index.ts | AIClient 类 (generateImage, generateVideo, getJobStatus, cancelJob) | 已实现 |
| packages/ai-sdk | src/providers/mock.ts | Mock 图片/视频生成 (模拟进度) | 已实现 |
| packages/ai-sdk | src/providers/kling.ts | Kling API 桩 | 骨架 |
| packages/shared-types | src/index.ts | CanvasNodeData, CanvasEdgeData, ProjectData, ApiResponse, SkillSession | 已实现 |
| lib/generation.ts | client 端 | generate() 封装 + localStorage 历史 | 已实现 |

### 生成数据流

```
NodeActionBar / RightPropertyPanel / 生成 UI
       │
       ▼
lib/generation.ts::generate({prompt, modelId, type, params})
       │
       ▼  fetch POST
/api/generate (统一路由)
       │
       ├── type === 'text'   → /api/skill/message
       ├── type === 'image'  → /api/generate/image → packages/ai-sdk (mock)
       ├── type === 'video'  → /api/generate/video → packages/ai-sdk (mock)
       ├── type === 'audio'  → /api/generate/audio → packages/ai-sdk (mock)
       └── type === 'script' → /api/skill/message
       │
       ▼
返回 { success, data: { content, url, duration } }
       │
       ├── updateNodeData(nodeId, { status, generatedContent, generatedUrl })
       └── localStorage.setItem('libtv_gen_history', [...])
```

---

## 数据流总图

### 用户创建节点流程

```
LeftSidebar 点击节点类型
       │
       ▼
handleAddNode(type)
       │
       ▼
useCanvasStore.addNode(type, centerPos)
       │
       ├── 生成 UUID
       ├── 分配默认尺寸
       ├── 设置初始 data (空)
       ├── deselectNode(旧)
       └── push 到 nodes[]
       │
       ▼
NodeRenderer 重新渲染
       │
       ├── 找到新节点 → 匹配组件类型
       ├── TextNode/ImageNode/... (positioned div)
       │   ├── Header + 内容区
       │   ├── PortHandle × 2
       │   └── NodeActionBar
       └── RightPropertyPanel 自动打开
```

### 用户连线 → 生成流程

```
1. PortHandle (output) onMouseDown
       │  store.startConnection(nodeId, handleId)
       ▼
2. InfiniteCanvas onMouseMove (连接虚线跟随)
       │  store.updateConnectionEnd(x, y)
       ▼
3a. PortHandle (input) onMouseUp (直接连接)
       │  store.completeConnection(targetNodeId, targetHandleId)
       ▼
   EdgeRenderer 绘制新边

3b. Empty canvas onClick (创建新节点连接)
       │  显示 ConnectionContextMenu
       ▼
   选择节点类型
       │  handleContextMenuSelect(type)
       ▼
   store.addNode(type, pos) → store.addEdge(...) → store.selectNode(newNode.id)
       ▼
   新节点 + 自动连线 + RightPropertyPanel 打开
       ▼
   在 NodeActionBar 或 RightPropertyPanel 中输入提示词
       ▼
   handleGenerate()
       │  lib/generation.generate()
       │  POST /api/generate
       ▼
   结果显示在节点底部 / 侧边栏
```

---

## 未解决的问题 / 待办

1. **RightPropertyPanel vs NodeActionBar 重复**: 两个组件都有生成控制 (模型选择、提示词、翻译、高级设置、批量、生成按钮)。用户应确认是否两者都要保留，或移除其中一个。

2. **LightingPanel / AngleViewPanel**: 已创建骨架文件，但功能未实现，未集成到主布局。

3. **BottomTimeline / ToolboxPanel**: 已创建但未集成到 AppShell。

4. **laytout/RightPanel.tsx**: 不再被任何组件引用 (死代码)。可以删除。

5. **canvas/NodeGenerationPanel.tsx**: 不再被任何组件引用 (死代码)。可以删除。

6. **ScriptNode 完整功能**: Tab 界面已实现但场景编辑功能还未完整。

7. **WebSocket**: 服务器端有桩代码但未连接前端。
