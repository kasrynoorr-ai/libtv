# LibTV 模型集成方案

## 方案对比: Ollama 本地模型 + CC Switch 风格 API 代理

---

## 核心问题

这个项目要生成视频内容，需要两种模型来源：

| 类型 | 用途 | 例子 |
|------|------|------|
| **文本/脚本模型** | 写剧本、对话、描述 | Ollama 本地模型 + 云端 API (GPT, DeepSeek, Qwen, Kimi...) |
| **媒体生成模型** | 图片/视频/音频生成 | 云端 API (LibLib AI, Kling, Seedance, Fish Speech...) |

---

## 方案一: 外部工具链接 (不推荐)

### 把 CC Switch 作为外部依赖

```
[Browser] → [Next.js /api/generate] → [CC Switch localhost:15721] → [各 API 提供商]
                                                                     → [Ollama localhost:11434]
```

**问题**:
- CC Switch 是 Rust/Tauri 桌面应用，专为 CLI 工具 (Claude Code, Codex) 设计，不是为 Web 后端服务的
- 多一层网络跳转，增加延迟和故障点
- 用户必须额外安装、配置、维护 CC Switch
- CC Switch 通过注入环境变量工作，Web 应用无法利用这个机制
- 浏览器环境中跨域（CORS）问题

**结论**: ❌ 不适合本项目

---

## 方案二: 完全嵌入项目 (推荐)

### 架构

```
┌──────────────────────────────────────────────────────────────────┐
│                 LibTV 内部模型网关 (Internal Model Gateway)          │
│                                                                  │
│  [Browser UI]                                                    │
│   ├── NodeActionBar (模型选择器 + 提示词)                           │
│   ├── RightPropertyPanel GenerationSection                        │
│   └── Dashboard (ProviderManager + OllamaPanel)                   │
│        │                                                         │
│        ▼  fetch() POST                                           │
│  ┌─────────────────────────────────────────────────────────────┐ │
│  │  /api/generate (统一模型路由)                                  │ │
│  │                                                              │ │
│  │  请求: { prompt, modelId, provider, apiKey, baseUrl, ... }    │ │
│  │                                                              │ │
│  │  ┌────────────────── Model Router ──────────────────┐        │ │
│  │  │                                                   │        │ │
│  │  │  modelId.startsWith('ollama-')                    │        │ │
│  │  │   └─► POST http://localhost:11434/api/generate    │        │ │
│  │  │                                                   │        │ │
│  │  │  provider + apiKey + baseUrl (OpenAI兼容)         │        │ │
│  │  │   └─► POST {baseUrl}/chat/completions             │        │ │
│  │  │                                                   │        │ │
│  │  │  provider === 'google' + apiKey                    │        │ │
│  │  │   └─► POST generativelanguage.googleapis.com/...   │        │ │
│  │  │                                                   │        │ │
│  │  │  媒体模型 (image/video/audio)                      │        │ │
│  │  │   └─► POST 对应生成端点                             │        │ │
│  │  └───────────────────────────────────────────────────┘        │ │
│  └─────────────────────────────────────────────────────────────┘ │
│        │                                                         │
│        ▼  localStorage（持久化配置）                               │
│  ┌─────────────────────────────────────────────────────────────┐ │
│  │  ProviderManager ←→ libtv_providers                         │ │
│  │  - 12 个预置提供商                                           │ │
│  │  - 每个提供商: baseUrl, apiKey, models[], modelDetails{}      │ │
│  │  - Ollama 自动同步                                           │ │
│  │                                                              │ │
│  │  OllamaPanel → handleSyncToProvider → update libtv_providers  │ │
│  │                                                              │ │
│  │  ApiKeyManager ←→ libtv_api_keys                             │ │
│  │  - 统一的 API 密钥管理                                        │ │
│  └─────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────┘
```

### 核心原则: CC Switch 的精神, 但嵌入到后端

CC Switch 最核心的架构理念是：**统一的 API 网关 + 智能路由 + 提供商管理**。这些我们在项目内部实现：

| CC Switch 功能 | LibTV 实现方式 | 状态 |
|----------------|---------------|------|
| 本地 API 代理 | `/api/ollama` 代理 localhost:11434 | ✅ 已完成 |
| 统一请求路由 | `/api/generate` 统一路由到各提供商 | ✅ 已完成 |
| 提供商管理 | ProviderManager + `libtv_providers` localStorage | ✅ 已完成 |
| API 密钥管理 | ApiKeyManager + `libtv_api_keys` localStorage | ✅ 已完成 |
| 模型自动发现 | OllamaPanel 自动检测本地模型 + 同步按钮 | 🔧 待修复 |
| 协议适配 (OpenAI ↔ Anthropic) | OpenAI 兼容格式已支持；Anthropic 待添加 | ⏳ 部分完成 |
| 故障转移 (Circuit Breaker) | 待实现：请求失败时自动切换到备用模型 | ❌ 未实现 |
| 用量/费用追踪 | GenerationHistory + localStorage 已有，但无费用追踪 | ⏳ 部分完成 |
| 动态模型发现 | `/v1/models` 端点自动发现云端可用模型 | ❌ 未实现 |

---

## 实现步骤

### 已解决的问题 (本次会话完成)

| 修复项 | 文件 | 说明 |
|--------|------|------|
| Ollama route 添加 delete 操作 | `/api/ollama/route.ts` | POST `action: 'delete'` 现在会调用 Ollama API 删除模型 |
| OllamaPanel 同步按钮 | `OllamaPanel.tsx` | 添加「同步到选择器」按钮，点击后将检测到的模型写入 `libtv_providers` |
| 修复重复函数定义 | `OllamaPanel.tsx` | 移除了 handlePullModel/handleDeleteModel 的重复定义 |
| 同步消息显示 | `OllamaPanel.tsx` | 同步完成后显示成功/失败提示 |

### 待解决的链式问题

要让 Ollama 和云 API 端到端工作，需要修复以下链条：

#### 链 1: Ollama 本地模型

```
Ollama 正常运行
    ↓
OllamaPanel 检测到模型 ✅ (已工作)
    ↓
点击「同步到选择器」按钮 ✅ (本次修复)
    ↓
handleSyncToProvider 写入 libtv_providers ✅ (代码已存在)
    ↓
NodeActionBar / RightPropertyPanel 中显示模型 ❌
    └── 问题: 模型列表是硬编码的，新增/未知模型不会出现
    └── 修复: NODE_TYPE_MODEL_IDS 需要动态读取 libtv_providers
    ↓
用户选择模型, 点击生成 ✅
    ↓
lib/generation.ts::findProviderForModel() ✅ (已正确处理 ollama- 前缀)
    ↓
fetch POST /api/generate with provider info ✅
    ↓
/api/generate route → handleOllama() → localhost:11434 ✅
    ↓
返回结果 ✅
```

#### 链 2: 云 API 模型 (CC Switch 风格)

```
ProviderManager 中配置提供商
    ├── baseUrl (如 https://api.openai.com/v1)
    ├── apiKey (如 sk-xxx)
    └── 启用需要的模型
    ↓
保存到 libtv_providers (localStorage) ✅
    ↓
NodeActionBar / RightPropertyPanel 中显示模型 ❌
    └── 问题: 和 Ollama 一样, 模型列表硬编码
    └── 修复: 动态合并 AVAILABLE_MODELS + libtv_providers 中的模型
    ↓
lib/generation.ts::findProviderForModel() ❌
    └── 问题: 对于非 Ollama 的 provider，匹配逻辑需要改进
    └── modelId 如 'qwen-max' 需要匹配 provider.models 中的 'qwen-max'
    ↓
fetch POST /api/generate with provider, apiKey, baseUrl ✅
    ↓
/api/generate → handleOpenAICompatible() ✅ (支持 OpenAI 兼容格式)
```

---

## 需要修改的文件清单

### 1. 动态模型选择器 (关键)

**问题**: `NodeActionBar.tsx` 和 `RightPropertyPanel.tsx` 中的 `NODE_TYPE_MODEL_IDS` 是硬编码的。

**修复方案**: 
```typescript
// 替换:
const NODE_TYPE_MODEL_IDS = { text: ['gvlm-3.1', 'ollama-llama3.1', ...], ... };

// 改为动态读取:
function getAvailableModels(nodeType: NodeType): AIModel[] {
  // 1. 从 AVAILABLE_MODELS 获取预定义模型
  const predefined = AVAILABLE_MODELS.filter(m => MODEL_TYPE_MAP[nodeType]?.includes(m.id));
  // 2. 从 libtv_providers localStorage 获取动态模型
  const providerModels = getProviderModelsForType(nodeType);
  // 3. 合并去重
  return mergeModels(predefined, providerModels);
}
```

这样当用户:
- 通过 ProviderManager 添加/启用新模型 → 自动出现在选择器中
- 通过 OllamaPanel 同步本地模型 → 自动出现在选择器中
- 禁用某个模型 → 从选择器中消失

### 2. API 密钥发送 (重要)

**问题**: `ApiKeyManager` 存储的密钥 (`libtv_api_keys`) 没有被 `lib/generation.ts` 读取。

**修复方案**: `findProviderForModel()` 中，如果 provider 没有 apiKey，尝试从 `libtv_api_keys` 中查找匹配的密钥。

### 3. 模型类型推断

**问题**: 从 provider 同步的模型没有类型标记（text/image/video/audio），无法路由到正确的选择器。

**修复方案**: `handleSyncToProvider` 写入 modelDetails 时，需要标记模型类型。Ollama 模型统一为 `type: 'text'`。未来其他 provider 需要根据 capabilities 推断。

### 4. 故障转移 (新功能)

**可选但推荐**: 当 API 调用失败时自动尝试备用模型。

```typescript
// 在 /api/generate 中
async function generateWithFallback(options) {
  const primaryModel = options.modelId;
  try {
    return await tryModel(primaryModel, options);
  } catch (err) {
    // 自动切换到同类型的备选模型
    const fallback = getFallbackModel(primaryModel);
    if (fallback) return await tryModel(fallback, options);
    throw err;
  }
}
```

---

## 配置示例

### 如何配置云 API

**DeepSeek** (OpenAI 兼容格式):
```
提供商: DeepSeek
baseUrl: https://api.deepseek.com/v1
apiKey: sk-xxxxxxxx
模型: deepseek-chat, deepseek-coder
```

**通义千问 Qwen** (OpenAI 兼容格式):
```
提供商: Qwen
baseUrl: https://dashscope.aliyuncs.com/compatible-mode/v1
apiKey: sk-xxxxxxxx
模型: qwen-max, qwen-plus, qwen-turbo
```

**Kimi/Moonshot** (OpenAI 兼容格式):
```
提供商: Moonshot
baseUrl: https://api.moonshot.cn/v1
apiKey: sk-xxxxxxxx
模型: moonshot-v1-8k, moonshot-v1-32k, moonshot-v1-128k
```

**Google Gemini**:
```
提供商: Google
apiKey: AIzaxxxxxxxx
模型: gemini-2.0-flash, gemini-2.0-pro
```

**图片/视频提供商**:
```
提供商: LibLib AI (或 Kling, Seedance)
baseUrl: https://api.liblib.ai/v1  (示例)
apiKey: sk-xxxxxxxx
模型: lib-nano-pro, lib-nano (图片), seedance-2.0 (视频)
```

### 如何配置 Ollama 本地模型

```
Ollama 服务启动后:
  ollama serve

拉取模型:
  ollama pull qwen2.5      # 通义千问
  ollama pull deepseek-r1  # DeepSeek
  ollama pull llama3.1     # Llama
  ollama pull mistral      # Mistral
  ollama pull gemma2       # Gemma
  ollama pull phi-4        # Phi-4

在后台页面同步:
  打开 Dashboard → Ollama 管理 → 点击「同步到选择器」
  模型自动出现在节点的模型选择器中
```

---

## 优先推荐的工作流

### 开发测试阶段
```
Ollama 本地模型 (免费, 无需网络)
  └── 用于测试: 剧本生成、文本创作
  └── 模型: qwen2.5 (中文强) + deepseek-r1 (推理强)
```

### 正式使用阶段
```
文本/脚本: 云端 API (DeepSeek / Qwen / GPT)
  └── 质量更高、速度更快
  └── 费用低: DeepSeek ~¥0.5/百万 token

图片: LibLib AI / 其他图片 API
  └── 按张计费

视频: Kling / Seedance / 其他视频 API
  └── 按秒计费

音频: Fish Speech / TTS API
  └── 按时长计费
```

### 混合模式
```
文本/剧本 → Ollama 本地模型 (免费)
图片     → 云端 API (按需)
视频     → 云端 API (按需)
音频     → 云端 API (按需)
```

---

## 技术决策总结

| 决策 | 结论 | 原因 |
|------|------|------|
| Ollama: 嵌入还是外部 | ✅ **嵌入** | 已有 `/api/ollama` 代理和本地检测，只需修复链条 |
| CC Switch: 嵌入还是链接 | ✅ **嵌入其架构理念** | CC Switch 是 CLI 工具，不适合 Web 项目；但其"统一网关"理念直接重构到 `/api/generate` 中 |
| 模型选择器 | ✅ **动态读取** | 硬编码不可扩展，需要从 localStorage provider config 动态构建 |
| API 密钥 | ✅ **统一管理** | ApiKeyManager 需要真正接入生成流程 |
| 故障转移 | ⏳ **后续实现** | 先让单一路径完全工作，再添加自动切换 |
| 费用追踪 | ⏳ **后续实现** | 需要在 `/api/generate` 中记录 token 用量 |
