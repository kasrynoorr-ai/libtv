'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { ProviderManager } from '@/components/dashboard/ProviderManager';
import { OllamaPanel } from '@/components/dashboard/OllamaPanel';
import { ApiKeyManager } from '@/components/dashboard/ApiKeyManager';
import { GenerationHistory } from '@/components/dashboard/GenerationHistory';
import { SystemSettings } from '@/components/dashboard/SystemSettings';
import {
  Brain,
  Activity,
  Key,
  FileText,
  BarChart3,
  Settings,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Terminal,
  Zap,
  Server,
  Globe,
  Loader2,
  Plus,
  ToggleLeft,
  ToggleRight,
  ChevronDown,
  ChevronRight,
  Box,
} from 'lucide-react';

type Tab = 'overview' | 'models' | 'providers' | 'api-keys' | 'generations' | 'settings' | 'ollama';

interface ModelStatus {
  id: string;
  name: string;
  type: string;
  status: 'online' | 'offline' | 'error';
  latency: string;
  callsToday: number;
  lastUsed: string;
  nodeTypes: string[];
}

interface ApiKey {
  id: string;
  name: string;
  key: string;
  created: string;
  lastUsed: string;
  status: 'active' | 'expired' | 'revoked';
}

export default function DashboardPage() {
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [models, setModels] = useState<ModelStatus[]>([]);
  const [apiKeys, setApiKeys] = useState<ApiKey[]>([]);
  const [loading, setLoading] = useState(true);
  // Removed: genHistory, genHistoryLoading, genFilter — now managed by GenerationHistory component

  // Provider management state
  const [providers, setProviders] = useState<any[]>([]);
  const [providersLoading, setProvidersLoading] = useState(false);
  const [expandedProviders, setExpandedProviders] = useState<Record<string, boolean>>({});

  // Read tab from URL query params
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get('tab') as Tab | null;
    if (tabParam && ['overview', 'models', 'providers', 'api-keys', 'generations', 'settings', 'ollama'].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, []);

  // Mock data
  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch('/api/models');
        const data = await res.json();
        if (data.success) {
          setModels(
            data.data.models.map((m: any, i: number) => ({
              ...m,
              latency: `${Math.floor(Math.random() * 300) + 50}ms`,
              callsToday: Math.floor(Math.random() * 1000) + 100,
              lastUsed: `${Math.floor(Math.random() * 10) + 1} 分钟前`,
            }))
          );
        }
      } catch (e) {
        console.error('Failed to fetch models', e);
        // Fallback: use local model data
        setModels([
          { id: 'gvlm-3.1', name: 'GVLM 3.1', type: 'text', status: 'online', latency: '45ms', callsToday: 1523, lastUsed: '2 分钟前', nodeTypes: ['script', 'text'] },
          { id: 'lib-nano-pro', name: 'Lib Nano Pro', type: 'image', status: 'online', latency: '120ms', callsToday: 892, lastUsed: '5 分钟前', nodeTypes: ['image'] },
          { id: 'lib-nano', name: 'Lib Nano', type: 'image', status: 'online', latency: '98ms', callsToday: 445, lastUsed: '15 分钟前', nodeTypes: ['image'] },
          { id: 'seedance-2.0', name: 'Seedance 2.0 VIP', type: 'video', status: 'online', latency: '230ms', callsToday: 167, lastUsed: '30 分钟前', nodeTypes: ['video', 'video_composite'] },
          { id: 'kling-3.0', name: '可灵 3.0', type: 'video', status: 'online', latency: '180ms', callsToday: 89, lastUsed: '1 小时前', nodeTypes: ['video'] },
        ]);
      }
      setLoading(false);
    };
    fetchData();
  }, []);

  // Generation history is now managed by the GenerationHistory component

  // Fetch providers
  const fetchProviders = useCallback(async () => {
    setProvidersLoading(true);
    try {
      const res = await fetch('/api/admin/providers');
      const data = await res.json();
      if (data.success) {
        setProviders(data.data.providers);
      }
    } catch (e) {
      console.error('Failed to fetch providers', e);
      // Fallback: try loading from localStorage
      try {
        const cached = localStorage.getItem('libtv_providers');
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setProviders(parsed);
          }
        }
      } catch {}
    }
    setProvidersLoading(false);
  }, []);

  useEffect(() => {
    if (activeTab === 'providers' || activeTab === 'models') {
      fetchProviders();
    }
  }, [activeTab, fetchProviders]);

  const toggleProviderExpand = (id: string) => {
    setExpandedProviders((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleToggleModel = async (providerId: string, modelId: string, enabled: boolean) => {
    try {
      await fetch('/api/admin/providers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'toggle-model', providerId, modelId, enabled }),
      });
      fetchProviders();
    } catch (e) {
      console.error('Failed to toggle model', e);
    }
  };

  // Mock API keys
  useEffect(() => {
    setApiKeys([
      {
        id: '1',
        name: '默认密钥',
        key: 'sk-libtv-' + 'a'.repeat(32),
        created: '2025-12-01',
        lastUsed: '2 分钟前',
        status: 'active',
      },
      {
        id: '2',
        name: '开发测试',
        key: 'sk-libtv-' + 'b'.repeat(32),
        created: '2026-01-15',
        lastUsed: '1 小时前',
        status: 'active',
      },
    ]);
  }, []);

  const stats = [
    {
      label: '模型在线',
      value: `${models.filter((m) => m.status === 'online').length}/${models.length}`,
      icon: Server,
      color: 'text-emerald-400',
      bg: 'bg-emerald-500/10',
    },
    {
      label: '今日调用',
      value: models.reduce((s, m) => s + m.callsToday, 0).toLocaleString(),
      icon: Zap,
      color: 'text-violet-400',
      bg: 'bg-violet-500/10',
    },
    {
      label: 'API 密钥',
      value: apiKeys.length,
      icon: Key,
      color: 'text-cyan-400',
      bg: 'bg-cyan-500/10',
    },
    {
      label: '系统状态',
      value: '正常',
      icon: Activity,
      color: 'text-emerald-400',
      bg: 'bg-emerald-500/10',
    },
  ];

  const tabs: { id: Tab; label: string; icon: React.ComponentType<any> }[] = [
    { id: 'overview', label: '概览', icon: BarChart3 },
    { id: 'models', label: '模型管理', icon: Brain },
    { id: 'providers', label: '提供商', icon: Server },
    { id: 'api-keys', label: 'API 密钥', icon: Key },
    { id: 'generations', label: '生成记录', icon: FileText },
    { id: 'settings', label: '系统设置', icon: Settings },
    { id: 'ollama', label: 'Ollama 本地', icon: Box },
  ];

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Top bar */}
      <header className="h-14 border-b border-zinc-800 flex items-center justify-between px-6 bg-zinc-950/80 backdrop-blur-xl fixed top-0 left-0 right-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-600 to-cyan-600 flex items-center justify-center">
            <span className="text-white font-bold text-xs">L</span>
          </div>
          <span className="font-semibold text-sm">LibTV 管理后台</span>
          <span className="px-2 py-0.5 text-[10px] rounded bg-zinc-800 text-zinc-500 font-mono">
            v0.1.0
          </span>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => window.open('/', '_blank')}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors"
          >
            <Globe className="w-3.5 h-3.5" />
            返回创作台
          </button>
          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-violet-500 to-cyan-500" />
        </div>
      </header>

      {/* Sidebar */}
      <aside className="fixed left-0 top-14 bottom-0 w-56 bg-zinc-900/50 border-r border-zinc-800 z-40">
        <nav className="p-3 space-y-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                  activeTab === tab.id
                    ? 'bg-violet-500/10 text-violet-400'
                    : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-300'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </nav>
        <div className="absolute bottom-4 left-3 right-3 px-3 py-2 rounded-lg bg-zinc-800/50 text-[11px] text-zinc-500">
          <div className="flex items-center gap-2 mb-1">
            <Server className="w-3 h-3 text-emerald-400" />
            系统运行中
          </div>
          <p>API 基础路径: /api</p>
        </div>
      </aside>

      {/* Main content */}
      <main className="ml-56 pt-14 p-6">
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <h1 className="text-lg font-semibold">系统概览</h1>

            {/* Stats cards */}
            <div className="grid grid-cols-4 gap-4">
              {stats.map((stat) => {
                const Icon = stat.icon;
                return (
                  <div
                    key={stat.label}
                    className="bg-zinc-900 border border-zinc-800 rounded-xl p-4"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs text-zinc-500">{stat.label}</span>
                      <div className={`w-8 h-8 rounded-lg ${stat.bg} flex items-center justify-center`}>
                        <Icon className={`w-4 h-4 ${stat.color}`} />
                      </div>
                    </div>
                    <p className="text-2xl font-semibold text-zinc-100">{stat.value}</p>
                  </div>
                );
              })}
            </div>

            {/* Model status table */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-zinc-800 flex items-center justify-between">
                <h2 className="text-sm font-medium">模型运行状态</h2>
                <button className="p-1 hover:bg-zinc-800 rounded transition-colors">
                  <RefreshCw className="w-3.5 h-3.5 text-zinc-500" />
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-xs text-zinc-500 border-b border-zinc-800">
                      <th className="text-left px-4 py-2.5 font-medium">模型名称</th>
                      <th className="text-left px-4 py-2.5 font-medium">类型</th>
                      <th className="text-left px-4 py-2.5 font-medium">状态</th>
                      <th className="text-left px-4 py-2.5 font-medium">延迟</th>
                      <th className="text-left px-4 py-2.5 font-medium">今日调用</th>
                      <th className="text-left px-4 py-2.5 font-medium">最后使用</th>
                    </tr>
                  </thead>
                  <tbody>
                    {models.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-zinc-500 text-xs">
                          暂无模型数据 — 请确保 dev server 已正常启动
                        </td>
                      </tr>
                    ) : (
                    models.map((model) => (
                      <tr key={model.id} className="border-b border-zinc-800/50 hover:bg-zinc-800/30">
                        <td className="px-4 py-3">
                          <span className="text-zinc-300">{model.name}</span>
                        </td>
                        <td className="px-4 py-3 text-zinc-500 capitalize">{model.type}</td>
                        <td className="px-4 py-3">
                          {model.status === 'online' ? (
                            <span className="flex items-center gap-1.5 text-emerald-400">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              在线
                            </span>
                          ) : (
                            <span className="flex items-center gap-1.5 text-red-400">
                              <AlertCircle className="w-3.5 h-3.5" />
                              离线
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-zinc-400 font-mono text-xs">{model.latency}</td>
                        <td className="px-4 py-3 text-zinc-300">{model.callsToday.toLocaleString()}</td>
                        <td className="px-4 py-3 text-zinc-500">{model.lastUsed}</td>
                      </tr>
                    )))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* API info */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
              <h2 className="text-sm font-medium mb-3 flex items-center gap-2">
                <Terminal className="w-4 h-4 text-violet-400" />
                API 接口
              </h2>
              <div className="space-y-2">
                {[
                  { method: 'GET', path: '/api/models', desc: '获取所有模型列表' },
                  { method: 'GET', path: '/api/models?type=image', desc: '按类型筛选模型' },
                  { method: 'POST', path: '/api/models', desc: '执行模型操作（生成/测试）' },
                  { method: 'POST', path: '/api/generate/image', desc: '图片生成' },
                  { method: 'POST', path: '/api/generate/video', desc: '视频生成' },
                  { method: 'POST', path: '/api/skills/message', desc: 'AI 技能调用' },
                  { method: 'GET', path: '/api/generation/status?jobId=', desc: '查询生成任务状态' },
                ].map((api) => (
                  <div key={`${api.method}-${api.path}`} className="flex items-center gap-3 text-xs">
                    <span
                      className={`px-1.5 py-0.5 rounded font-mono font-medium ${
                        api.method === 'GET'
                          ? 'bg-emerald-500/10 text-emerald-400'
                          : api.method === 'POST'
                          ? 'bg-violet-500/10 text-violet-400'
                          : 'bg-cyan-500/10 text-cyan-400'
                      }`}
                    >
                      {api.method}
                    </span>
                    <code className="text-zinc-400 font-mono">{api.path}</code>
                    <span className="text-zinc-600">— {api.desc}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'models' && (
          <div className="space-y-6">
            <h1 className="text-lg font-semibold">模型管理</h1>

            {/* Node → Model mapping grid */}
            <div className="grid grid-cols-3 gap-3">
              {[
                { node: '文本 / 脚本', models: ['GVLM 3.1'], color: 'text-violet-400', bg: 'bg-violet-500/10' },
                { node: '图片', models: ['Lib Nano Pro', 'Lib Nano'], color: 'text-cyan-400', bg: 'bg-cyan-500/10' },
                { node: '视频', models: ['Seedance 2.0 VIP', '可灵 3.0'], color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
                { node: '视频合成', models: ['Seedance 2.0 VIP'], color: 'text-cyan-400', bg: 'bg-cyan-500/10' },
                { node: '音频', models: ['Lib TTS', 'Fish Speech 1.5'], color: 'text-amber-400', bg: 'bg-amber-500/10' },
              ].map((item) => (
                <div key={item.node} className={`${item.bg} border border-zinc-800 rounded-xl p-3`}>
                  <p className="text-xs text-zinc-500 mb-2">{item.node}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {item.models.map((m) => (
                      <span key={m} className={`text-[11px] px-2 py-0.5 rounded-full ${item.bg} ${item.color}`}>
                        {m}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Provider-Organized Model Cards */}
            {providersLoading ? (
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-12 flex items-center justify-center">
                <Loader2 className="w-6 h-6 text-zinc-600 animate-spin" />
              </div>
            ) : (
              <div className="space-y-4">
                {providers.filter(p => p.status === 'active').map((provider) => {
                  const isExpanded = expandedProviders[provider.id] ?? true;
                  const enabledModels = Object.entries(provider.modelDetails || {}).filter(
                    ([, m]: any) => m.enabled
                  );
                  return (
                    <div
                      key={provider.id}
                      className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden"
                    >
                      {/* Provider header */}
                      <button
                        onClick={() => toggleProviderExpand(provider.id)}
                        className="w-full px-4 py-3 flex items-center gap-3 hover:bg-zinc-800/30 transition-colors"
                      >
                        {isExpanded ? (
                          <ChevronDown className="w-4 h-4 text-zinc-500 shrink-0" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-zinc-500 shrink-0" />
                        )}
                        <div className="w-8 h-8 rounded-lg bg-zinc-800 flex items-center justify-center">
                          <Brain className="w-4 h-4 text-violet-400" />
                        </div>
                        <div className="flex-1 text-left">
                          <div className="flex items-center gap-2">
                            <h3 className="text-sm font-medium text-zinc-200">{provider.name}</h3>
                            <span className={`text-[10px] px-1.5 py-0.5 rounded ${
                              provider.status === 'active'
                                ? 'bg-emerald-500/10 text-emerald-400'
                                : 'bg-zinc-800 text-zinc-500'
                            }`}>
                              {provider.status === 'active' ? '已连接' : '未连接'}
                            </span>
                          </div>
                          <p className="text-xs text-zinc-500">
                            {enabledModels.length} 个模型 · {Object.keys(provider.modelDetails).length} 个可用
                          </p>
                        </div>
                      </button>

                      {/* Model list */}
                      {isExpanded && (
                        <div className="border-t border-zinc-800 px-4 py-3 space-y-3">
                          {Object.entries(provider.modelDetails || {}).map(([modelId, model]: any) => (
                            <div
                              key={modelId}
                              className={`rounded-lg border ${
                                model.enabled
                                  ? 'bg-zinc-800/40 border-zinc-700/50'
                                  : 'bg-zinc-800/20 border-zinc-800/30 opacity-60'
                              } p-3 transition-all`}
                            >
                              <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-medium text-zinc-200">{model.name}</span>
                                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-500 capitalize">{model.type}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                  {/* Enable/disable toggle */}
                                  <button
                                    onClick={() => handleToggleModel(provider.id, modelId, !model.enabled)}
                                    className={`p-1 rounded transition-colors ${
                                      model.enabled
                                        ? 'text-emerald-400 hover:bg-emerald-500/10'
                                        : 'text-zinc-600 hover:bg-zinc-800'
                                    }`}
                                  >
                                    {model.enabled ? (
                                      <ToggleRight className="w-4 h-4" />
                                    ) : (
                                      <ToggleLeft className="w-4 h-4" />
                                    )}
                                  </button>
                                </div>
                              </div>

                              {/* Capabilities */}
                              <div className="flex flex-wrap gap-1 mb-2">
                                {model.capabilities?.map((cap: string) => (
                                  <span
                                    key={cap}
                                    className="text-[10px] px-1.5 py-0.5 rounded bg-violet-500/10 text-violet-400"
                                  >
                                    {cap.replace(/-/g, ' ')}
                                  </span>
                                ))}
                              </div>

                              {/* Parameters preview */}
                              {model.parameters && model.parameters.length > 0 && (
                                <div className="flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-zinc-500">
                                  {model.parameters.map((p: any) => (
                                    <span key={p.key}>
                                      {p.label}: <span className="text-zinc-400 font-mono">{p.default}{p.key === 'duration' ? 's' : ''}</span>
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Inactive providers */}
                {providers.filter(p => p.status !== 'active').length > 0 && (
                  <div className="mt-4">
                    <p className="text-xs text-zinc-600 mb-2 px-1">未配置的提供商</p>
                    <div className="grid grid-cols-2 gap-3">
                      {providers.filter(p => p.status !== 'active').map((provider) => (
                        <button
                          key={provider.id}
                          onClick={() => { setActiveTab('providers'); }}
                          className="bg-zinc-900/50 border border-dashed border-zinc-800 rounded-xl p-4 text-left hover:bg-zinc-800/50 transition-colors group"
                        >
                          <div className="flex items-center gap-2 mb-1">
                            <Plus className="w-3.5 h-3.5 text-zinc-600 group-hover:text-zinc-400" />
                            <span className="text-sm text-zinc-500 group-hover:text-zinc-300">{provider.name}</span>
                          </div>
                          <p className="text-[10px] text-zinc-700">点击配置 API 密钥和端点</p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === 'providers' && <ProviderManager />}

        {activeTab === 'api-keys' && <ApiKeyManager />}

        {activeTab === 'generations' && <GenerationHistory />}

        {activeTab === 'settings' && <SystemSettings />}
        {activeTab === 'ollama' && <OllamaPanel />}

      </main>
    </div>
  );
}
