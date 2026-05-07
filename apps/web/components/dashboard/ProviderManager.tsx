'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Server,
  Brain,
  CheckCircle2,
  AlertCircle,
  Loader2,
  RefreshCw,
  Power,
  PowerOff,
  Link2,
  Key,
  Clock,
  TestTube,
  X,
  Save,
  ChevronDown,
  ChevronRight,
  Trash2,
  ToggleLeft,
  ToggleRight,
  Eye,
  EyeOff,
  Pen,
  Plus,
} from 'lucide-react';

interface ModelDetail {
  name: string;
  type: string;
  capabilities: string[];
  parameters: any[];
  enabled: boolean;
}

interface Provider {
  id: string;
  name: string;
  baseUrl: string;
  apiKey: string;
  status: 'active' | 'inactive' | 'error';
  models: string[];
  modelDetails: Record<string, ModelDetail>;
  createdAt: string;
  timeout: number;
  maxRetries: number;
}

interface TestResult {
  id: string;
  status: string;
  latency?: string;
  message?: string;
}

const STORAGE_KEY = 'libtv_providers';
const SETTINGS_KEY = 'libtv_settings';

// ─── localStorage helpers ──────────────────────────────────────────────

function loadFromStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch { return fallback; }
}

function saveToStorage(key: string, data: any) {
  if (typeof window === 'undefined') return;
  try { localStorage.setItem(key, JSON.stringify(data)); } catch {}
}

// ─── ProviderManager ───────────────────────────────────────────────────

export function ProviderManager() {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<Record<string, TestResult>>({});
  const [testingId, setTestingId] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // ── Editing state ──
  const [editProviderId, setEditProviderId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<Provider>>({});
  const [showApiKey, setShowApiKey] = useState<Record<string, boolean>>({});

  const fetchProviders = useCallback(async () => {
    setLoading(true);

    // Step 1: Load from localStorage first (user's saved config — API keys, enabled models)
    const saved = loadFromStorage<Provider[]>(STORAGE_KEY, []);
    if (saved.length > 0) {
      setProviders(saved);
    }

    // Step 2: Fetch API defaults in background (for new providers not yet in localStorage)
    try {
      const res = await fetch('/api/admin/providers');
      const data = await res.json();
      if (data.success) {
        const apiProviders: Provider[] = data.data.providers;

        if (saved.length === 0) {
          // First load ever — use API defaults as-is
          setProviders(apiProviders);
          saveToStorage(STORAGE_KEY, apiProviders);
        } else {
          // Merge: keep user's saved settings, but add any new providers from API
          // that don't exist in localStorage yet
          const savedIds = new Set(saved.map((p) => p.id));
          const newProviders = apiProviders.filter((p) => !savedIds.has(p.id));
          if (newProviders.length > 0) {
            const merged = [...saved, ...newProviders];
            setProviders(merged);
            saveToStorage(STORAGE_KEY, merged);
          }
        }
      }
    } catch {
      // Offline — already using localStorage from Step 1
    }

    setLoading(false);
  }, []);

  useEffect(() => { fetchProviders(); }, [fetchProviders]);

  const toggleExpand = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
    // Close edit mode when collapsing
    if (editProviderId === id) setEditProviderId(null);
  };

  // ── Edit mode ──

  const startEditing = (provider: Provider) => {
    setEditProviderId(provider.id);
    setEditForm({
      baseUrl: provider.baseUrl,
      apiKey: provider.apiKey,
      timeout: provider.timeout,
      maxRetries: provider.maxRetries,
    });
  };

  const cancelEditing = () => {
    setEditProviderId(null);
    setEditForm({});
  };

  const handleEditChange = (field: string, value: any) => {
    setEditForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSaveProvider = async (providerId: string) => {
    setSavingId(providerId);
    setMessage(null);

    // Optimistic local update
    const updatedProviders = providers.map((p) =>
      p.id === providerId
        ? { ...p, ...editForm, apiKey: editForm.apiKey || p.apiKey }
        : p,
    );
    setProviders(updatedProviders);
    saveToStorage(STORAGE_KEY, updatedProviders);

    try {
      const res = await fetch('/api/admin/providers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update',
          provider: { id: providerId, ...editForm },
        }),
      });
      const data = await res.json();
      if (data.success) {
        setMessage({ type: 'success', text: `${providerId} 配置已保存` });
      } else {
        // Revert on failure
        fetchProviders();
        setMessage({ type: 'error', text: data.error || '保存失败' });
      }
    } catch {
      // Still saved to localStorage
      setMessage({ type: 'success', text: `${providerId} 已保存到本地` });
    }

    setSavingId(null);
    setEditProviderId(null);
    setEditForm({});
  };

  // ── Test connection ──

  const handleTestConnection = async (providerId: string) => {
    setTestingId(providerId);
    setTestResults((prev) => ({ ...prev, [providerId]: { id: providerId, status: 'testing', message: '测试连接中...' } }));

    try {
      const res = await fetch('/api/admin/providers', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ providerId, action: 'test' }),
      });
      const data = await res.json();
      if (data.success) {
        setTestResults((prev) => ({ ...prev, [providerId]: { id: providerId, ...data.data } }));
        // Update status
        const updated = providers.map((p) =>
          p.id === providerId ? { ...p, status: data.data.status || p.status } : p,
        );
        setProviders(updated);
        saveToStorage(STORAGE_KEY, updated);
      } else {
        setTestResults((prev) => ({ ...prev, [providerId]: { id: providerId, status: 'error', message: data.error || '连接失败' } }));
      }
    } catch {
      setTestResults((prev) => ({ ...prev, [providerId]: { id: providerId, status: 'error', message: '连接失败' } }));
    }
    setTestingId(null);
  };

  // ── Toggle model ──

  const handleToggleModel = async (providerId: string, modelId: string, enabled: boolean) => {
    // Optimistic update
    const updated = providers.map((p) => {
      if (p.id !== providerId) return p;
      const details = { ...p.modelDetails };
      if (details[modelId]) details[modelId] = { ...details[modelId], enabled };
      return { ...p, modelDetails: details };
    });
    setProviders(updated);
    saveToStorage(STORAGE_KEY, updated);

    try {
      await fetch('/api/admin/providers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'toggle-model', providerId, modelId, enabled }),
      });
    } catch {
      // localStorage already updated
    }
  };

  // ── Delete provider ──

  const handleDeleteProvider = async (providerId: string) => {
    if (!confirm(`确定要删除提供商 "${providerId}" 吗？`)) return;
    const updated = providers.filter((p) => p.id !== providerId);
    setProviders(updated);
    saveToStorage(STORAGE_KEY, updated);
    try {
      await fetch(`/api/admin/providers?id=${providerId}`, { method: 'DELETE' });
    } catch {}
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 text-zinc-600 animate-spin" />
      </div>
    );
  }

  const activeProviders = providers.filter((p) => p.status === 'active');
  const inactiveProviders = providers.filter((p) => p.status !== 'active');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-zinc-100">AI 提供商管理</h1>
          <p className="text-sm text-zinc-500 mt-0.5">编辑 API 端点、密钥、超时等配置，更改会自动保存到本地</p>
        </div>
        <button
          onClick={fetchProviders}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" /> 刷新
        </button>
      </div>

      {/* Message toast */}
      {message && (
        <div className={`px-4 py-2.5 rounded-xl text-xs flex items-center gap-2 ${
          message.type === 'success'
            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
            : 'bg-red-500/10 text-red-400 border border-red-500/20'
        }`}>
          {message.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          {message.text}
          <button onClick={() => setMessage(null)} className="ml-auto hover:opacity-70">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Stats bar */}
      <div className="grid grid-cols-4 gap-3">
        <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl px-4 py-3">
          <p className="text-[11px] text-zinc-500">提供商总数</p>
          <p className="text-xl font-semibold text-zinc-100 mt-1">{providers.length}</p>
        </div>
        <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl px-4 py-3">
          <p className="text-[11px] text-zinc-500">已连接</p>
          <p className="text-xl font-semibold text-emerald-400 mt-1">{activeProviders.length}</p>
        </div>
        <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl px-4 py-3">
          <p className="text-[11px] text-zinc-500">可用模型</p>
          <p className="text-xl font-semibold text-violet-400 mt-1">
            {activeProviders.reduce((sum, p) => sum + Object.values(p.modelDetails).filter((m) => m.enabled).length, 0)}
          </p>
        </div>
        <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl px-4 py-3">
          <p className="text-[11px] text-zinc-500">待配置</p>
          <p className="text-xl font-semibold text-amber-400 mt-1">{inactiveProviders.length}</p>
        </div>
      </div>

      {/* Provider list */}
      <div className="space-y-2">
        {providers.map((provider) => {
          const isExpanded = expandedId === provider.id;
          const isEditing = editProviderId === provider.id;
          const modelCount = Object.keys(provider.modelDetails).length;
          const enabledCount = Object.values(provider.modelDetails).filter((m) => m.enabled).length;
          const testResult = testResults[provider.id];

          return (
            <div
              key={provider.id}
              className={`bg-zinc-900/80 border rounded-xl overflow-hidden transition-all ${
                provider.status === 'active' ? 'border-zinc-800' : 'border-zinc-800/50 opacity-80'
              }`}
            >
              {/* ── Provider header ── */}
              <div className="flex items-center gap-4 px-4 py-3">
                <button
                  onClick={() => toggleExpand(provider.id)}
                  className="p-1 hover:bg-zinc-800 rounded-lg transition-colors shrink-0"
                >
                  {isExpanded ? (
                    <ChevronDown className="w-4 h-4 text-zinc-500" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-zinc-500" />
                  )}
                </button>

                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  provider.status === 'active' ? 'bg-emerald-500/10' : 'bg-zinc-800'
                }`}>
                  <Server className={`w-5 h-5 ${
                    provider.status === 'active' ? 'text-emerald-400' : 'text-zinc-500'
                  }`} />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-zinc-200">{provider.name}</span>
                    <span className={`flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-medium ${
                      provider.status === 'active'
                        ? 'bg-emerald-500/10 text-emerald-400'
                        : provider.status === 'error'
                        ? 'bg-red-500/10 text-red-400'
                        : 'bg-zinc-800 text-zinc-500'
                    }`}>
                      {provider.status === 'active' ? (
                        <><CheckCircle2 className="w-2.5 h-2.5" /> 已连接</>
                      ) : provider.status === 'error' ? (
                        <><AlertCircle className="w-2.5 h-2.5" /> 错误</>
                      ) : (
                        <><PowerOff className="w-2.5 h-2.5" /> 未配置</>
                      )}
                    </span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-500">
                      {enabledCount}/{modelCount} 模型
                    </span>
                  </div>
                  <p className="text-xs text-zinc-500 mt-0.5 font-mono truncate">{provider.baseUrl}</p>
                </div>

                {/* Action buttons */}
                <div className="flex items-center gap-1 shrink-0">
                  {/* Edit */}
                  <button
                    onClick={() => isEditing ? cancelEditing() : startEditing(provider)}
                    className={`p-2 rounded-lg transition-colors ${
                      isEditing ? 'bg-violet-500/10 text-violet-400' : 'hover:bg-zinc-800 text-zinc-500'
                    }`}
                    title={isEditing ? '取消编辑' : '编辑配置'}
                  >
                    <Pen className="w-4 h-4" />
                  </button>
                  {/* Test */}
                  <button
                    onClick={() => handleTestConnection(provider.id)}
                    disabled={testingId === provider.id}
                    className="p-2 hover:bg-zinc-800 rounded-lg transition-colors"
                    title="测试连接"
                  >
                    {testingId === provider.id ? (
                      <Loader2 className="w-4 h-4 text-zinc-500 animate-spin" />
                    ) : (
                      <TestTube className="w-4 h-4 text-zinc-500 hover:text-cyan-400" />
                    )}
                  </button>
                  {/* Delete */}
                  <button
                    onClick={() => handleDeleteProvider(provider.id)}
                    className="p-2 hover:bg-red-500/10 rounded-lg transition-colors"
                    title="删除提供商"
                  >
                    <Trash2 className="w-4 h-4 text-zinc-500 hover:text-red-400" />
                  </button>
                  {testResult && testResult.id === provider.id && testResult.status !== 'testing' && (
                    <span className={`text-[10px] px-2 ${
                      testResult.status === 'success' || testResult.status === 'active'
                        ? 'text-emerald-400' : 'text-red-400'
                    }`}>
                      {testResult.latency || testResult.message}
                    </span>
                  )}
                </div>
              </div>

              {/* ── Expanded: details + edit form ── */}
              {isExpanded && (
                <div className="border-t border-zinc-800 px-4 py-4">
                  {/* Connection details — editable */}
                  <div className="grid grid-cols-4 gap-3 mb-4">
                    {[
                      {
                        label: 'API 端点',
                        value: isEditing ? editForm.baseUrl ?? '' : provider.baseUrl,
                        icon: Link2,
                        field: 'baseUrl',
                        editing: isEditing,
                      },
                      {
                        label: 'API 密钥',
                        value: isEditing ? editForm.apiKey ?? '' : (provider.apiKey ? `${provider.apiKey.slice(0, 12)}...${provider.apiKey.slice(-4)}` : '未设置'),
                        icon: Key,
                        field: 'apiKey',
                        editing: isEditing,
                        masked: !showApiKey[provider.id],
                      },
                      {
                        label: '超时时间',
                        value: isEditing ? (editForm.timeout ?? '').toString() : `${provider.timeout}s`,
                        icon: Clock,
                        field: 'timeout',
                        editing: isEditing,
                      },
                      {
                        label: '最大重试',
                        value: isEditing ? (editForm.maxRetries ?? '').toString() : `${provider.maxRetries} 次`,
                        icon: RefreshCw,
                        field: 'maxRetries',
                        editing: isEditing,
                      },
                    ].map((item) => (
                      <div key={item.label} className="flex items-center gap-2.5 p-3 rounded-lg bg-zinc-800/30 border border-zinc-800/50">
                        <item.icon className="w-4 h-4 text-zinc-600 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <p className="text-[10px] text-zinc-600">{item.label}</p>
                          {item.editing ? (
                            <div className="flex items-center gap-1">
                              {item.field === 'apiKey' ? (
                                <>
                                  <input
                                    className="w-full bg-zinc-800 border border-zinc-700 rounded text-[11px] px-1.5 py-0.5 text-zinc-200 font-mono outline-none focus:border-violet-500/50"
                                    value={item.value}
                                    onChange={(e) => handleEditChange(item.field, e.target.value)}
                                    type={item.masked ? 'password' : 'text'}
                                    placeholder="输入 API 密钥"
                                  />
                                  <button
                                    onClick={() => setShowApiKey((prev) => ({ ...prev, [provider.id]: !prev[provider.id] }))}
                                    className="p-0.5 hover:bg-zinc-700 rounded shrink-0"
                                  >
                                    {item.masked ? (
                                      <EyeOff className="w-3 h-3 text-zinc-500" />
                                    ) : (
                                      <Eye className="w-3 h-3 text-zinc-500" />
                                    )}
                                  </button>
                                </>
                              ) : (
                                <input
                                  className="w-full bg-zinc-800 border border-zinc-700 rounded text-[11px] px-1.5 py-0.5 text-zinc-200 font-mono outline-none focus:border-violet-500/50"
                                  value={item.value}
                                  onChange={(e) => {
                                    const val = ['timeout', 'maxRetries'].includes(item.field)
                                      ? parseInt(e.target.value) || 0
                                      : e.target.value;
                                    handleEditChange(item.field, val);
                                  }}
                                  type={['timeout', 'maxRetries'].includes(item.field) ? 'number' : 'text'}
                                />
                              )}
                            </div>
                          ) : (
                            <p className={`text-xs font-mono truncate mt-0.5 ${
                              item.masked && provider.apiKey ? 'text-zinc-400' : 'text-zinc-300'
                            }`}>
                              {item.masked && provider.apiKey
                                ? '*'.repeat(20)
                                : (item.value || '—')}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Save / Cancel buttons */}
                  {isEditing && (
                    <div className="flex items-center gap-2 mb-4 pb-3 border-b border-zinc-800">
                      <button
                        onClick={() => handleSaveProvider(provider.id)}
                        disabled={savingId === provider.id}
                        className="flex items-center gap-1.5 px-4 py-1.5 text-xs rounded-lg bg-violet-500/10 text-violet-400 hover:bg-violet-500/20 transition-colors disabled:opacity-50"
                      >
                        {savingId === provider.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Save className="w-3.5 h-3.5" />
                        )}
                        保存配置
                      </button>
                      <button
                        onClick={cancelEditing}
                        className="px-4 py-1.5 text-xs rounded-lg bg-zinc-800 text-zinc-400 hover:bg-zinc-700 transition-colors"
                      >
                        取消
                      </button>
                    </div>
                  )}

                  {/* Models section */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">关联模型</h3>
                      <span className="text-[10px] text-zinc-600">{enabledCount} 个启用 · {modelCount} 个总计</span>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      {Object.entries(provider.modelDetails).map(([modelId, model]) => (
                        <div
                          key={modelId}
                          className={`rounded-xl border p-3 transition-all ${
                            model.enabled
                              ? 'bg-zinc-800/40 border-zinc-700/60'
                              : 'bg-zinc-800/20 border-zinc-800/30 opacity-60'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                              <Brain className="w-4 h-4 text-violet-400" />
                              <div>
                                <span className="text-sm font-medium text-zinc-200">{model.name}</span>
                                <span className="text-[10px] text-zinc-500 ml-2 capitalize">{model.type}模型</span>
                              </div>
                            </div>
                            <button
                              onClick={() => handleToggleModel(provider.id, modelId, !model.enabled)}
                              className={`p-1 rounded-lg transition-colors ${
                                model.enabled
                                  ? 'text-emerald-400 hover:bg-emerald-500/10'
                                  : 'text-zinc-600 hover:bg-zinc-700'
                              }`}
                              title={model.enabled ? '点击停用' : '点击启用'}
                            >
                              {model.enabled ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                            </button>
                          </div>

                          <div className="flex flex-wrap gap-1 mb-2">
                            {model.capabilities.map((cap) => (
                              <span key={cap} className="text-[10px] px-1.5 py-0.5 rounded bg-violet-500/10 text-violet-400">
                                {cap.replace(/-/g, ' ')}
                              </span>
                            ))}
                          </div>

                          {model.parameters && model.parameters.length > 0 && (
                            <div className="flex flex-wrap gap-3 text-[10px] text-zinc-600">
                              {model.parameters.slice(0, 4).map((p: any) => (
                                <span key={p.key}>
                                  {p.label}: <span className="text-zinc-400 font-mono">{p.default}{p.key === 'duration' ? 's' : ''}</span>
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Inactive providers */}
      {inactiveProviders.length > 0 && (
        <div>
          <h2 className="text-xs font-semibold text-zinc-600 uppercase tracking-wider mb-3 px-1">待配置提供商</h2>
          <div className="grid grid-cols-2 gap-3">
            {inactiveProviders.map((provider) => (
              <div
                key={provider.id}
                className="bg-zinc-900/50 border border-dashed border-zinc-800 rounded-xl p-4 flex items-center gap-4 cursor-pointer hover:bg-zinc-800/50 transition-colors"
                onClick={() => { setExpandedId(provider.id); startEditing(provider); }}
              >
                <div className="w-10 h-10 rounded-xl bg-zinc-800 flex items-center justify-center">
                  <Plus className="w-5 h-5 text-zinc-500" />
                </div>
                <div className="flex-1">
                  <h3 className="text-sm font-medium text-zinc-400">{provider.name}</h3>
                  <p className="text-xs text-zinc-600 mt-0.5">点击配置 API 密钥和端点信息</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="text-center text-xs text-zinc-700 pt-2">
        配置自动保存到浏览器本地存储 (localStorage)
      </div>
    </div>
  );
}
