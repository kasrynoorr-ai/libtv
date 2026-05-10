'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Download,
  RefreshCw,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Terminal,
  Trash2,
  ExternalLink,
  ChevronDown,
  ChevronRight,
  Brain,
  HardDrive,
  Tag,
  Box,
  ArrowUpDown,
} from 'lucide-react';

interface LocalModel {
  name: string;
  model: string;
  size: string;
  digest: string;
  modifiedAt: string;
  details: {
    family: string;
    parameterSize: string;
    quantization: string;
  };
}

/**
 * Given a raw Ollama model name (e.g. "qwen2.5:latest" or "llama3.1"),
 * return the internal model ID we use across the app (e.g. "ollama-qwen2.5").
 */
function toInternalModelId(name: string): string {
  const base = name.split(':')[0].toLowerCase();
  // Known model name mapping for consistency
  const map: Record<string, string> = {
    'llama3.1': 'ollama-llama3.1',
    'llama3': 'ollama-llama3.1',
    'qwen2.5': 'ollama-qwen2.5',
    'qwen': 'ollama-qwen2.5',
    'qwen2.5-coder': 'ollama-qwen2.5-coder',
    'deepseek-coder-v2': 'ollama-deepseek-coder-v2',
    'deepseek-r1': 'ollama-deepseek-r1',
    'deepseek': 'ollama-deepseek-r1',
    'mistral': 'ollama-mistral',
    'gemma2': 'ollama-gemma2',
    'gemma': 'ollama-gemma2',
    'gemma4': 'ollama-gemma4',
    'gemma-4': 'ollama-gemma-4-31b',
    'gemma-4-31b': 'ollama-gemma-4-31b',
    'gemma-4-31b-jang': 'ollama-gemma-4-31b-jang',
    'phi-4': 'ollama-phi4',
    'phi4': 'ollama-phi4',
    'phi': 'ollama-phi4',
    'yi': 'ollama-yi',
    'falcon': 'ollama-falcon',
    'codellama': 'ollama-codellama',
    'mixtral': 'ollama-mixtral',
  };
  return map[base] || `ollama-${base}`;
}

export function OllamaPanel() {
  const [models, setModels] = useState<LocalModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'unknown' | 'connected' | 'disconnected'>('unknown');
  const [testing, setTesting] = useState(false);
  const [pulling, setPulling] = useState(false);
  const [pullModelName, setPullModelName] = useState('');
  const [expandedModel, setExpandedModel] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  const SYNCED_KEY = 'libtv_ollama_synced';

  const fetchModels = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/ollama');
      const data = await res.json();
      if (data.success && Array.isArray(data.data?.models)) {
        const list = data.data.models;
        setModels(list);
        // Only show "connected" if we got real models OR the endpoint said "Ollama 未运行"
        // (empty array with _note means disconnected)
        setConnectionStatus(list.length > 0 || !data.data?._note ? 'connected' : 'disconnected');
      } else {
        setModels([]);
        setConnectionStatus('disconnected');
      }
    } catch {
      setModels([]);
      setConnectionStatus('disconnected');
      setError('无法连接到 Ollama 服务');
    }
    setLoading(false);
  }, []);

  useEffect(() => { fetchModels(); }, [fetchModels]);

  const handleTestConnection = async () => {
    setTesting(true);
    setError(null);
    try {
      const res = await fetch('/api/ollama', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'test' }),
      });
      const data = await res.json();
      if (data.success && data.data?.status === 'active') {
        setConnectionStatus('connected');
        fetchModels();
      } else {
        setConnectionStatus('disconnected');
        setError(data.error || '连接测试失败');
      }
    } catch {
      setConnectionStatus('disconnected');
      setError('连接测试失败');
    }
    setTesting(false);
  };

  /**
   * Sync local Ollama models to the provider config so they appear
   * in the model selectors across the app (NodeActionBar etc.).
   *
   * Uses `ollama-xxx` prefixed IDs that match `types/models.ts` AVAILABLE_MODELS.
   */
  const handleSyncToProvider = useCallback(async () => {
    if (models.length === 0) return;
    setSyncing(true);
    setSyncMessage(null);

    try {
      const raw = localStorage.getItem('libtv_providers');
      let providers: any[] = raw ? JSON.parse(raw) : [];

      let ollamaProvider = providers.find((p: any) => p.id === 'ollama');

      if (!ollamaProvider) {
        ollamaProvider = {
          id: 'ollama',
          name: 'Ollama (本地模型)',
          baseUrl: 'http://localhost:11434',
          apiKey: '',
          status: 'active',
          models: [],
          modelDetails: {},
          createdAt: new Date().toISOString(),
          timeout: 120,
          maxRetries: 2,
        };
        providers.push(ollamaProvider);
      }

      // Update status
      ollamaProvider.status = 'active';
      ollamaProvider.baseUrl = 'http://localhost:11434';

      for (const localModel of models) {
        const baseName = localModel.name.split(':')[0].toLowerCase();
        const internalId = toInternalModelId(localModel.name);

        // The provider config stores model entries indexed by the
        // base model name (without ollama- prefix), because
        // lib/generation.ts strips "ollama-" when looking up the provider.
        if (!ollamaProvider.models.includes(baseName)) {
          ollamaProvider.models.push(baseName);
        }

        // Create or update model details — use internalId for the name
        if (!ollamaProvider.modelDetails[baseName]) {
          ollamaProvider.modelDetails[baseName] = {
            name: localModel.name,
            type: 'text',
            capabilities: ['script-generation', 'dialogue'],
            parameters: [
              { key: 'temperature', label: '创造性', type: 'slider', min: 0, max: 2, step: 0.1, default: 0.7 },
              { key: 'maxTokens', label: '最大长度', type: 'slider', min: 256, max: 8192, step: 256, default: 4096 },
            ],
            enabled: true,
          };
        } else {
          ollamaProvider.modelDetails[baseName].enabled = true;
        }
      }

      localStorage.setItem('libtv_providers', JSON.stringify(providers));
      localStorage.setItem(SYNCED_KEY, 'true');

      // Also store the exact Ollama model names (including tags like :7b, :14b)
      // so the generation pipeline can use the correct full name when calling Ollama API.
      const exactNames: Record<string, string> = {};
      for (const localModel of models) {
        const baseName = localModel.name.split(':')[0].toLowerCase();
        exactNames[baseName] = localModel.name; // e.g. "qwen2.5-coder" -> "qwen2.5-coder:7b"
      }
      localStorage.setItem('libtv_ollama_exact_names', JSON.stringify(exactNames));

      const modelCount = models.length;
      setSyncMessage(`已同步 ${modelCount} 个本地模型到模型选择器`);

      setTimeout(() => setSyncMessage(null), 3000);
    } catch (err: any) {
      setSyncMessage(`同步失败: ${err.message}`);
    }
    setSyncing(false);
  }, [models]);

  const handlePullModel = async () => {
    if (!pullModelName.trim()) return;
    setPulling(true);
    setError(null);
    try {
      const res = await fetch('/api/ollama', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'pull', model: pullModelName.trim() }),
      });
      const data = await res.json();
      if (data.success) {
        setPullModelName('');
        fetchModels();
      } else {
        setError(data.error || '拉取模型失败');
      }
    } catch {
      setError('拉取模型失败，请检查网络连接');
    }
    setPulling(false);
  };

  const handleDeleteModel = async (modelName: string) => {
    if (!confirm(`确定要删除模型 "${modelName}" 吗？`)) return;
    try {
      const res = await fetch('/api/ollama', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete', model: modelName }),
      });
      if (res.ok) fetchModels();
    } catch {
      setError('删除失败');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-6 h-6 text-zinc-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-zinc-100">Ollama 本地模型管理</h1>
          <p className="text-sm text-zinc-500 mt-0.5">管理本地运行的 Ollama 大语言模型</p>
        </div>
        <div className="flex items-center gap-2">
          {models.length > 0 && (
            <button
              onClick={handleSyncToProvider}
              disabled={syncing}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg bg-cyan-500/10 text-cyan-400 hover:bg-cyan-500/20 transition-colors"
              title="将本地模型同步到项目模型选择器"
            >
              {syncing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <ArrowUpDown className="w-3.5 h-3.5" />
              )}
              同步到选择器
            </button>
          )}
          <button
            onClick={handleTestConnection}
            disabled={testing}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors"
          >
            {testing ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Terminal className="w-3.5 h-3.5" />
            )}
            测试连接
          </button>
          <button
            onClick={fetchModels}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            刷新
          </button>
        </div>
      </div>

      {/* Connection status bar */}
      <div className={`rounded-xl border p-4 flex items-center gap-4 ${
        connectionStatus === 'connected'
          ? 'bg-emerald-500/5 border-emerald-500/20'
          : connectionStatus === 'disconnected'
          ? 'bg-red-500/5 border-red-500/20'
          : 'bg-zinc-900/50 border-zinc-800'
      }`}>
        {connectionStatus === 'connected' ? (
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          </div>
        ) : (
          <div className="w-10 h-10 rounded-xl bg-zinc-800 flex items-center justify-center">
            <AlertCircle className="w-5 h-5 text-zinc-500" />
          </div>
        )}
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-zinc-200">Ollama 服务状态</span>
            <span className={`text-[10px] px-2 py-0.5 rounded-full ${
              connectionStatus === 'connected'
                ? 'bg-emerald-500/10 text-emerald-400'
                : connectionStatus === 'disconnected'
                ? 'bg-red-500/10 text-red-400'
                : 'bg-zinc-800 text-zinc-500'
            }`}>
              {connectionStatus === 'connected' ? '已连接' : connectionStatus === 'disconnected' ? '未连接' : '未知'}
            </span>
          </div>
          <p className="text-xs text-zinc-500 mt-0.5">
            {connectionStatus === 'connected'
              ? `本地端点: http://localhost:11434 · ${models.length} 个模型`
              : 'Ollama 服务未运行。请执行 `ollama serve` 启动服务'}
          </p>
        </div>
        {connectionStatus === 'disconnected' && (
          <button
            onClick={handleTestConnection}
            className="px-3 py-1.5 text-xs rounded-lg bg-violet-500/10 text-violet-400 hover:bg-violet-500/20 transition-colors"
          >
            尝试连接
          </button>
        )}
      </div>

      {/* Sync message */}
      {syncMessage && (
        <div className="bg-cyan-500/10 border border-cyan-500/20 rounded-xl px-4 py-3 text-xs text-cyan-400 flex items-center gap-2">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          {syncMessage}
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-xs text-red-400">
          {error}
        </div>
      )}

      {/* Pull model */}
      {connectionStatus === 'connected' && (
        <div className="bg-zinc-900/80 border border-zinc-800 rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Download className="w-4 h-4 text-cyan-400" />
              <span className="text-sm font-medium text-zinc-200">拉取新模型</span>
            </div>
          </div>
          <div className="flex gap-2">
            <input
              className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-200 outline-none focus:border-cyan-500/50 transition-colors"
              value={pullModelName}
              onChange={(e) => setPullModelName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handlePullModel()}
              placeholder="输入模型名称，如 llama3.1, qwen2.5, deepseek-r1..."
            />
            <button
              onClick={handlePullModel}
              disabled={pulling || !pullModelName.trim()}
              className="flex items-center gap-1.5 px-4 py-2 text-xs rounded-lg bg-cyan-500/10 text-cyan-400 hover:bg-cyan-500/20 disabled:opacity-50 transition-colors"
            >
              {pulling ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              拉取
            </button>
          </div>
          <p className="text-[10px] text-zinc-600 mt-2">
            常用模型: llama3.1, qwen2.5, deepseek-r1, mistral, gemma2, phi-4, yi, falcon
          </p>
        </div>
      )}

      {/* Model list */}
      <div>
        <h2 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-3 flex items-center gap-2">
          <Box className="w-3.5 h-3.5" />
          已安装模型
          {models.length > 0 && (
            <span className="text-zinc-600 font-normal normal-case">({models.length})</span>
          )}
        </h2>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 text-zinc-600 animate-spin" />
          </div>
        ) : models.length === 0 ? (
          <div className="bg-zinc-900/50 border border-dashed border-zinc-800 rounded-xl p-8 text-center">
            <Box className="w-10 h-10 text-zinc-700 mx-auto mb-3" />
            <p className="text-sm text-zinc-500 mb-1">暂无本地模型</p>
            {connectionStatus === 'disconnected' ? (
              <p className="text-xs text-zinc-600">
                Ollama 服务未运行。请先执行 <code className="text-zinc-400 bg-zinc-800 px-1 rounded">ollama serve</code> 启动服务
              </p>
            ) : (
              <p className="text-xs text-zinc-600">
                使用上方的输入框拉取模型，或在终端执行 <code className="text-zinc-400 bg-zinc-800 px-1 rounded">ollama pull &lt;model&gt;</code>
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            {models.map((model) => {
              const isExpanded = expandedModel === model.name;
              return (
                <div
                  key={model.name}
                  className="bg-zinc-900/80 border border-zinc-800 rounded-xl overflow-hidden hover:border-zinc-700/50 transition-colors group"
                >
                  {/* Model row */}
                  <div className="flex items-center gap-3 px-4 py-3">
                    <button
                      onClick={() => setExpandedModel(isExpanded ? null : model.name)}
                      className="p-1 hover:bg-zinc-800 rounded-lg shrink-0"
                    >
                      {isExpanded ? (
                        <ChevronDown className="w-4 h-4 text-zinc-500" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-zinc-500" />
                      )}
                    </button>

                    <div className="w-9 h-9 rounded-lg bg-violet-500/10 flex items-center justify-center shrink-0">
                      <Brain className="w-4 h-4 text-violet-400" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-zinc-200">{model.name}</span>
                        {model.details?.parameterSize && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-500">
                            {model.details.parameterSize}
                          </span>
                        )}
                        {model.details?.quantization && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-500">
                            {model.details.quantization}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 text-[10px] text-zinc-500 mt-0.5">
                        <span className="flex items-center gap-1">
                          <HardDrive className="w-2.5 h-2.5" />
                          {model.size}
                        </span>
                        {model.details?.family && (
                          <span className="flex items-center gap-1">
                            <Tag className="w-2.5 h-2.5" />
                            {model.details.family}
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      onClick={() => handleDeleteModel(model.name)}
                      className="p-2 hover:bg-red-500/10 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                      title="删除模型"
                    >
                      <Trash2 className="w-4 h-4 text-zinc-500 hover:text-red-400" />
                    </button>
                  </div>

                  {/* Expanded details */}
                  {isExpanded && (
                    <div className="border-t border-zinc-800 px-4 py-3 space-y-2">
                      <div className="grid grid-cols-2 gap-3 text-xs">
                        {[
                          { label: '模型名称', value: model.name },
                          { label: '大小', value: model.size },
                          { label: '家族', value: model.details?.family || '-' },
                          { label: '参数规模', value: model.details?.parameterSize || '-' },
                          { label: '量化等级', value: model.details?.quantization || '-' },
                          { label: '摘要', value: model.digest || '-' },
                        ].map((item) => (
                          <div key={item.label} className="flex items-center justify-between bg-zinc-800/30 rounded-lg px-3 py-2">
                            <span className="text-zinc-500">{item.label}</span>
                            <span className="text-zinc-300 font-mono">{item.value}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Quick reference */}
      <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-4">
        <h3 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-3 flex items-center gap-2">
          <Terminal className="w-3.5 h-3.5" />
          快速命令
        </h3>
        <div className="space-y-2 text-xs">
          {[
            { cmd: 'ollama serve', desc: '启动 Ollama 服务' },
            { cmd: 'ollama pull llama3.1', desc: '拉取 Llama 3.1 模型' },
            { cmd: 'ollama pull qwen2.5', desc: '拉取通义千问 2.5' },
            { cmd: 'ollama pull deepseek-r1', desc: '拉取 DeepSeek R1' },
            { cmd: 'ollama list', desc: '列出已安装模型' },
            { cmd: 'ollama rm <model>', desc: '删除模型' },
          ].map((item) => (
            <div key={item.cmd} className="flex items-center gap-3">
              <code className="text-zinc-300 bg-zinc-800 px-2 py-1 rounded font-mono text-[10px] whitespace-nowrap">
                {item.cmd}
              </code>
              <span className="text-zinc-500">{item.desc}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
