# AI 模型调用架构方案

## 现状分析

当前项目已有骨架但**所有生成功能都是 mock 数据**，模型选择器和生成 API 没有实际连接任何 AI 模型。

### 已有的基础设施

| 组件 | 状态 | 说明 |
|------|------|------|
| 30+ 模型定义 (`types/models.ts`) | ✅ 已定义 | 覆盖 12 个提供商 |
| 提供商管理 UI (`ProviderManager.tsx`) | ✅ 完整 | 可编辑 baseUrl、API Key、超时 |
| Ollama 代理 API (`/api/ollama`) | ✅ 完整 | list/generate/pull/test |
| 统一生成路由 (`/api/generate`) | ⚠️ **只有 mock** | 不调用任何真实 API |
| 生成客户端 (`lib/generation.ts`) | ✅ 完整 | 带 localStorage 历史记录 |
| 提供商 API (`/api/admin/providers`) | ⚠️ **内存存储** | 重启丢失，未持久化 |

### 核心问题

```
用户点击 "生成" → lib/generation.ts → POST /api/generate → 返回 mock 数据
                                                              ↑
                                                        【从未调用任何真实 API】
```

1. **Ollama 模型不在 AVAILABLE_MODELS 数组中** → 模型选择器看不到本地模型
2. **`/api/generate` 路由只处理 6 个硬编码模型 ID** → 不路由到 Ollama
3. **服务端不知道 API Key** → Provider 配置在客户端 localStorage，但生成请求不携带
4. **生成全是 mock** → 没有实际的 HTTP 调用外部 API

---

## 方案对比

### 方案 A: 纯服务端代理 (Server-side Proxy) ⭐ 推荐

```
浏览器                                                      Ollama 服务
  │                                                          │
  │  POST /api/generate                                      │ localhost:11434
  │  { prompt, modelId, apiKey, baseUrl }                    │
  │                                                          │
  ▼                                                          │
Next.js API Route ── fetch('http://localhost:11434/api/generate')
  │                                                          │
  │  或者:                                                     │
  │  fetch('https://api.openai.com/v1/chat/completions')     │
  │  fetch('https://api.deepseek.com/v1/chat/completions')   │
  │  fetch('https://dashscope.aliyuncs.com/...')             │
  ▼                                                          │
返回结果给浏览器                                               │
```

**优点:**
- ✅ Ollama 在 localhost:11434 只能从服务端访问（浏览器 CORS 限制）
- ✅ API Key 不出现在客户端网络请求中（但本项目是本地工具，非 SaaS）
- ✅ 统一的重试、超时、错误处理
- ✅ 支持流式响应 (SSE)
- ✅ 不需要修改 Ollama 配置（浏览器跨域无需配置）

**缺点:**
- ❌ 所有请求通过 Node.js 转发，轻微性能损失
- ❌ Next.js API Routes 有 4MB 响应体限制（对图片/视频生成不适用）

### 方案 B: 纯客户端直连 (Client-side Direct)

```
浏览器 ── fetch('http://localhost:11434/api/generate')
     ── fetch('https://api.openai.com/v1/chat/completions')
     ── fetch('https://api.deepseek.com/v1/chat/completions')
```

**优点:**
- ✅ 直接，无中转
- ✅ 适合图片/视频生成的二进制数据

**缺点:**
- ❌ **Ollama 无法工作** — `localhost:11434` 浏览器因 CORS 拒绝
- ❌ 需要修改 Ollama 启动参数 `OLLAMA_ORIGINS=*`（安全风险）
- ❌ API Key 暴露在浏览器 DevTools 网络面板
- ❌ 不同 API 格式不统一，处理逻辑分散在各组件

### 方案 C: 混合架构 ⭐⭐ 强烈推荐

```
┌────────────────────────────────────────────────────────────────────┐
│  UI 层 (浏览器)                                                     │
│  NodeActionBar / RightPropertyPanel / 其他                         │
│       │                                                            │
│       ▼                                                            │
│  lib/generation.ts (统一客户端接口)                                   │
│       │                                                            │
│       ├── 文本生成 → POST /api/generate (服务端代理)                  │
│       │   (Ollama / OpenAI / DeepSeek / Qwen / Kimi / Gemini)       │
│       │                                                             │
│       ├── 图片生成 → 服务端 → /api/generate/image                    │
│       │   (LibLib/即梦等图片API - 保持mock直到有真实API Key)          │
│       │                                                             │
│       ├── 视频生成 → 服务端 → /api/generate/video                    │
│       │   (Seedance/可灵 - 保持mock)                                 │
│       │                                                             │
│       └── 音频生成 → 服务端 → /api/generate/audio                    │
│           (Fish Speech / TTS - 保持mock)                             │
│                                                                     │
│  客户端发送 API Key 和 baseUrl:                                       │
│  在每次生成请求中携带 provider 配置                                     │
│  配置来源: 用户在 ProviderManager 页面设置的 localStorage             │
└──────────────────────────┬──────────────────────────────────────────┘
                           │
┌──────────────────────────▼──────────────────────────────────────────┐
│  服务端 API 层 (Next.js Route Handlers)                              │
│                                                                     │
│  /api/generate                                                      │
│  接收: { prompt, modelId, provider, apiKey, baseUrl, params }       │
│                                                                     │
│  ┌──────────────────────────────────────────────────────────────┐   │
│  │  Model Router                                                  │  │
│  │                                                               │  │
│  │  provider === 'ollama'                                        │  │
│  │    → POST http://localhost:11434/api/generate                 │  │
│  │      { model: modelId, prompt, stream, options }              │  │
│  │                                                               │  │
│  │  provider === 'openai' / 'qwen' / 'deepseek' / 'moonshot'    │  │
│  │    → POST {baseUrl}/chat/completions                          │  │
│  │      Authorization: Bearer {apiKey}                           │  │
│  │      { model, messages: [{role:"user", content: prompt}] }    │  │
│  │                                                               │  │
│  │  provider === 'google' (Gemini)                               │  │
│  │    → POST {baseUrl}/models/{modelId}:generateContent          │  │
│  │      ?key={apiKey}                                            │  │
│  │      { contents: [{ parts: [{ text: prompt }] }] }           │  │
│  │                                                               │  │
│  │  provider === 'custom' (OpenAI-compatible)                    │  │
│  │    → POST {baseUrl}/chat/completions                          │  │
│  │                                                               │  │
│  │  provider === 'liblib' (图片/视频/音频)                         │  │
│  │    → 转发到 /api/generate/image 等 (mock)                      │  │
│  └──────────────────────────────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────────────────┘
```

---

## 实施方案

### 第1步: 添加 Ollama 模型到 AVAILABLE_MODELS

在 `types/models.ts` 的 text 模型区域末尾添加:

```typescript
// --- Ollama (本地模型) ---
{
  id: 'ollama-llama3.1',
  name: 'Llama 3.1 (本地)',
  provider: 'ollama',
  type: 'text',
  capabilities: ['script-generation', 'dialogue', 'polish'],
  parameters: [
    { key: 'temperature', label: '创造性', type: 'slider', min: 0, max: 2, step: 0.1, default: 0.8 },
    { key: 'maxTokens', label: '最大长度', type: 'slider', min: 256, max: 8192, step: 256, default: 4096 },
  ],
},
```

这样可以自动出现在模型选择器中。

### 第2步: 重写 /api/generate 路由

从 mock-only 改为真实 API 调用：

```typescript
// 核心逻辑
async function callModelAPI({ prompt, modelId, provider, apiKey, baseUrl, params }) {
  switch (provider) {
    case 'ollama':
      return callOllama(modelId, prompt, params);
    case 'openai': case 'qwen': case 'deepseek': case 'moonshot': case 'custom':
      return callOpenAICompatible(baseUrl, modelId, apiKey, prompt, params);
    case 'google':
      return callGemini(baseUrl, modelId, apiKey, prompt, params);
    default:
      return callLegacyMock(modelId, prompt, params);
  }
}
```

### 第3步: 更新 lib/generation.ts

在生成请求中额外发送 provider 信息:

```typescript
// 从 localStorage 读取已启用的提供商配置
const providers = JSON.parse(localStorage.getItem('libtv_providers') || '[]');
const activeModels = providers.flatMap(p => 
  Object.entries(p.modelDetails)
    .filter(([_, m]) => m.enabled)
    .map(([id, m]) => ({ modelId: id, ...p }))
);

// 在 generate() 中查找匹配的 provider
export async function generate(options) {
  const { modelId } = options;
  const provider = findProviderForModel(modelId);
  
  const res = await fetch('/api/generate', {
    method: 'POST',
    body: JSON.stringify({
      ...options,
      provider: provider?.id,
      apiKey: provider?.apiKey,
      baseUrl: provider?.baseUrl,
    }),
  });
}
```

### 第4步: 更新 NODE_TYPE_MODEL_IDS

在 NodeActionBar 和 RightPropertyPanel 的模型路由中添加 Ollama 模型:

```typescript
const NODE_TYPE_MODEL_IDS: Record<string, string[]> = {
  text: [
    'gvlm-3.1', 'qwen-max', 'deepseek-v4', 'kimi-k2', 
    'gemini-2.0-flash', 'gpt-4o',
    // Ollama 本地模型
    'ollama-llama3.1', 'ollama-qwen2.5', 'ollama-deepseek-r1',
  ],
};
```

---

## Ollama 调用方式详解

### 方式 1: 服务端代理 (本项目采用)

```
用户操作:
1. 启动 Ollama: ollama serve
2. 下载模型: ollama pull qwen2.5
3. 在项目 OllamaPanel 中点击 "连接测试"
4. 系统自动检测本地模型列表
5. 在节点模型选择器中选择本地模型
6. 输入提示词 → 点击生成 → 请求经服务端转发 → 返回结果
```

```
浏览器                                Next.js 服务端                   Ollama
  │                                      │                            │
  │  POST /api/generate                  │                            │
  │  { prompt, modelId:                  │                            │
  │    "ollama-qwen2.5",                 │                            │
  │    provider: "ollama" }              │                            │
  │                                      │                            │
  │ ──────────────────────────────────►  │                            │
  │                                      │  fetch POST                │
  │                                      │  http://localhost:11434    │
  │                                      │  /api/generate             │
  │                                      │  ────────────────────────► │
  │                                      │                            │
  │                                      │  ◄──────────────────────── │
  │                                      │  { response: "生成的文本" }  │
  │                                      │                            │
  │  ◄──────────────────────────────────  │                            │
  │  { success: true,                    │                            │
  │    data: { content: "生成的文本" } }  │                            │
```

**Ollama 不需要任何配置修改**。使用默认设置 `http://localhost:11434` 即可。

### 方式 2: CC Switch 式 API 调用 (外部模型)

```
用户操作:
1. 在 ProviderManager 中配置提供商:
   - OpenAI:  填入 API Key, baseUrl: https://api.openai.com/v1
   - DeepSeek: 填入 API Key, baseUrl: https://api.deepseek.com/v1
   - Qwen:     填入 API Key, baseUrl: https://dashscope.aliyuncs.com/api/v1
   - Kimi:     填入 API Key, baseUrl: https://api.moonshot.cn/v1
   - Gemini:   填入 API Key, baseUrl: https://generativelanguage.googleapis.com/v1beta
2. 启用需要的模型
3. 在节点模型选择器中选择已启用的云端模型
4. 生成请求 → 服务端代理转发到对应 API → 返回结果
```

**API Key 安全**: 对于本项目（本地工具），API Key 存储在浏览器 localStorage 中，生成请求时通过 POST body 发送到服务端，服务端再转发到外部 API。Key 不会出现在客户端 URL 或 HTML 中，但会出现在网络请求 JSON body 中。对于本地桌面工具这已经足够安全。

---

## 关键文件修改清单

| 文件 | 修改内容 | 优先级 |
|------|---------|--------|
| `types/models.ts` | 添加 Ollama 模型到 AVAILABLE_MODELS | P0 |
| `app/api/generate/route.ts` | 重写为真实 API 调用，支持 Ollama + OpenAI-compatible + Gemini | P0 |
| `lib/generation.ts` | 在请求中传递 provider/apiKey/baseUrl | P0 |
| `components/canvas/NodeActionBar.tsx` | NODE_TYPE_MODEL_IDS 添加 Ollama 模型 | P0 |
| `components/panels/RightPropertyPanel.tsx` | NODE_TYPE_MODEL_IDS 添加 Ollama 模型 | P0 |
| `hooks/useCanvasStore.ts` | nodeSizes 中的 NODE_TYPE_MODEL_IDS 添加 Ollama 模型 | P0 |
| `components/dashboard/OllamaPanel.tsx` | 改善 UI：检测后自动同步本地模型到提供商配置 | P1 |
| `components/dashboard/ProviderManager.tsx` | 支持持久化配置到 localStorage 并可从生成请求读取 | P1 |
| `types/models.ts` | 添加 ollama provider 类型 | P1 |

---

## 实施后数据流

### 文本/剧本生成 (Ollama + 云端 API)

```
用户输入 "写一个科幻短片剧本"
       │
       ▼
选择模型: "Qwen2.5 (本地)" 或 "DeepSeek V4" 或 "GPT-4o"
       │
       ▼
NodeActionBar.handleGenerate()
       │
       ▼
lib/generation.ts::generate({ prompt, modelId, type: 'text', params })
  ├── 查找 modelId 对应的 provider
  ├── 从 localStorage 读取 provider 配置
  └── POST /api/generate { prompt, modelId, provider, apiKey, baseUrl, params }
       │
       ▼
/api/generate 路由:
  ├── provider === 'ollama'
  │   └── fetch('http://localhost:11434/api/generate', { model, prompt })
  │       └── 返回 { response, done, ... }
  │           └── 格式化 → { content: result.response }
  │
  ├── provider === 'openai' | 'deepseek' | 'qwen' | 'moonshot' | 'custom'
  │   └── fetch('{baseUrl}/chat/completions', {
  │     method: 'POST',
  │     headers: { Authorization: `Bearer ${apiKey}` }
  │     body: { model, messages: [{ role: 'user', content: prompt }], ... }
  │   })
  │   └── 返回 { choices: [{ message: { content } }] }
  │       └── 格式化 → { content: choice.message.content }
  │
  └── provider === 'google'
      └── fetch('{baseUrl}/models/{model}:generateContent?key={apiKey}', {
        body: { contents: [{ parts: [{ text: prompt }] }] }
      })
      └── 返回 { candidates: [{ content: { parts: [{ text }] } }] }
          └── 格式化 → { content: candidate.content.parts[0].text }

       │
       ▼
返回 → updateNodeData(nodeId, { status: 'completed', generatedContent })
       │
       ▼
NodeActionBar / RightPropertyPanel 显示结果
```

### 图片/视频/音频生成

```
图片/视频/音频 → 保持现有 mock + 真实 API 转发
               → text 类生成优先接入真实模型
               → 媒体生成等待用户提供真实 API Key
```

---

## 为什么不推荐纯客户端直连

### 对于 Ollama

```bash
# 如果要浏览器直连 Ollama，需要修改配置
$ OLLAMA_ORIGINS=* ollama serve
# 或者设置环境变量
$ export OLLAMA_ORIGINS=*
$ ollama serve
```

但这存在安全风险：
- 任何网页都可以访问你的本地 Ollama
- 占用本地 GPU 资源

**服务端代理通过 localhost 访问 Ollama，完全不需要修改配置，是最安全的方式。**

### 对于 CC Switch 风格 API

浏览器直连 API 会暴露 API Key：
```
浏览器 DevTools → Network → 请求详情 → 看到 API Key
```

虽然本项目是本地桌面工具，但 API Key 暴露在 DevTools 中仍然不理想。服务端代理可以隐藏 Key（至少不会出现在请求 URL 中）。

---

## 总结

| 维度 | Ollama 本地模型 | CC Switch 风格外部 API |
|------|----------------|----------------------|
| 接入方式 | 服务端代理 | 服务端代理 |
| API Key | 不需要 | 存储在 localStorage |
| 模型选择 | 自动检测 | 手动配置 |
| 调用协议 | Ollama API | OpenAI-compatible |
| 配置步骤 | 安装 Ollama → 下载模型 → 连接测试 | 填入 API Key 和 Endpoint |
| 推荐度 | ⭐⭐⭐ 核心功能 | ⭐⭐⭐ 扩展功能 |
