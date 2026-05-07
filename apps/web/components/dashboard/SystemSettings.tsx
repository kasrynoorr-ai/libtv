'use client';

import React, { useState, useEffect } from 'react';
import {
  Settings,
  Globe,
  Wifi,
  Brain,
  Gauge,
  Clock,
  Save,
  CheckCircle2,
  AlertCircle,
  X,
  RefreshCw,
  HardDrive,
  Server,
} from 'lucide-react';

interface SystemConfig {
  apiBasePath: string;
  websocketUrl: string;
  defaultModel: string;
  maxConcurrentTasks: number;
  taskTimeout: number;
  tempDirectory: string;
  logLevel: string;
}

const STORAGE_KEY = 'libtv_settings';

const DEFAULT_CONFIG: SystemConfig = {
  apiBasePath: '/api',
  websocketUrl: 'ws://localhost:3001',
  defaultModel: 'gvlm-3.1',
  maxConcurrentTasks: 5,
  taskTimeout: 300,
  tempDirectory: '/tmp/libtv',
  logLevel: 'info',
};

const MODEL_OPTIONS = [
  { value: 'gvlm-3.1', label: 'GVLM 3.1 (LibLib)' },
  { value: 'qwen-max', label: 'Qwen Max (通义千问)' },
  { value: 'deepseek-v4', label: 'DeepSeek V4' },
  { value: 'kimi-k2', label: 'Kimi K2 (月之暗面)' },
  { value: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash (Google)' },
  { value: 'gpt-4o', label: 'GPT-4o (OpenAI)' },
  { value: 'bigbanana-70b', label: 'Big Banana 70B' },
  { value: 'doubao-pro', label: '豆包 Pro (火山引擎)' },
  { value: 'lib-nano-pro', label: 'Lib Nano Pro (图片)' },
  { value: 'seedance-2.0', label: 'Seedance 2.0 VIP (视频)' },
];

const LOG_LEVELS = ['debug', 'info', 'warn', 'error'];

function loadConfig(): SystemConfig {
  if (typeof window === 'undefined') return DEFAULT_CONFIG;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...DEFAULT_CONFIG, ...JSON.parse(raw) } : DEFAULT_CONFIG;
  } catch {
    return DEFAULT_CONFIG;
  }
}

function saveConfig(config: SystemConfig) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {}
}

export function SystemSettings() {
  const [config, setConfig] = useState<SystemConfig>(DEFAULT_CONFIG);
  const [originalConfig, setOriginalConfig] = useState<SystemConfig>(DEFAULT_CONFIG);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    const loaded = loadConfig();
    setConfig(loaded);
    setOriginalConfig(loaded);
    setLoading(false);
  }, []);

  const handleChange = (field: keyof SystemConfig, value: any) => {
    setConfig((prev) => ({ ...prev, [field]: value }));
    setDirty(true);
  };

  const handleSave = () => {
    setSaving(true);
    setMessage(null);
    try {
      saveConfig(config);
      setOriginalConfig(config);
      setDirty(false);
      setMessage({ type: 'success', text: '设置已保存到本地存储' });
    } catch {
      setMessage({ type: 'error', text: '保存失败，请重试' });
    }
    setSaving(false);
  };

  const handleReset = () => {
    if (!confirm('确定要恢复所有设置为默认值吗？')) return;
    setConfig(DEFAULT_CONFIG);
    saveConfig(DEFAULT_CONFIG);
    setOriginalConfig(DEFAULT_CONFIG);
    setDirty(false);
    setMessage({ type: 'success', text: '已恢复默认设置' });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-6 h-6 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const hasChanges = JSON.stringify(config) !== JSON.stringify(originalConfig);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-zinc-100">系统设置</h1>
          <p className="text-sm text-zinc-500 mt-0.5">
            配置 API 端点、默认模型、性能参数等系统设置
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleReset}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg bg-zinc-800 text-zinc-400 hover:bg-zinc-700 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            恢复默认
          </button>
          <button
            onClick={handleSave}
            disabled={saving || !hasChanges}
            className={`flex items-center gap-1.5 px-4 py-1.5 text-xs rounded-lg transition-colors ${
              hasChanges
                ? 'bg-violet-500/10 text-violet-400 hover:bg-violet-500/20'
                : 'bg-zinc-800 text-zinc-600 cursor-not-allowed'
            }`}
          >
            {saving ? (
              <div className="w-3.5 h-3.5 border-2 border-violet-400 border-t-transparent rounded-full animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            保存设置
          </button>
        </div>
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

      {/* API Configuration */}
      <div className="bg-zinc-900/80 border border-zinc-800 rounded-xl p-5 space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-zinc-800">
          <Globe className="w-4 h-4 text-violet-400" />
          <h2 className="text-sm font-medium text-zinc-200">API 配置</h2>
          {dirty && <span className="text-[10px] text-amber-400 ml-auto">有未保存的更改</span>}
        </div>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm text-zinc-400">API 基础路径</label>
              <p className="text-[10px] text-zinc-600 mt-0.5">所有 API 请求的前缀路径</p>
            </div>
            <input
              className="w-64 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-sm text-zinc-200 font-mono outline-none focus:border-violet-500/50 transition-colors"
              value={config.apiBasePath}
              onChange={(e) => handleChange('apiBasePath', e.target.value)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm text-zinc-400">WebSocket 地址</label>
              <p className="text-[10px] text-zinc-600 mt-0.5">实时通信和状态推送</p>
            </div>
            <input
              className="w-64 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-sm text-zinc-200 font-mono outline-none focus:border-violet-500/50 transition-colors"
              value={config.websocketUrl}
              onChange={(e) => handleChange('websocketUrl', e.target.value)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm text-zinc-400">默认模型</label>
              <p className="text-[10px] text-zinc-600 mt-0.5">新建节点时默认选择的模型</p>
            </div>
            <select
              className="w-64 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-sm text-zinc-200 outline-none focus:border-violet-500/50 transition-colors"
              value={config.defaultModel}
              onChange={(e) => handleChange('defaultModel', e.target.value)}
            >
              {MODEL_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm text-zinc-400">临时目录</label>
              <p className="text-[10px] text-zinc-600 mt-0.5">生成文件的临时存储路径</p>
            </div>
            <input
              className="w-64 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-sm text-zinc-200 font-mono outline-none focus:border-violet-500/50 transition-colors"
              value={config.tempDirectory}
              onChange={(e) => handleChange('tempDirectory', e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Performance */}
      <div className="bg-zinc-900/80 border border-zinc-800 rounded-xl p-5 space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-zinc-800">
          <Gauge className="w-4 h-4 text-cyan-400" />
          <h2 className="text-sm font-medium text-zinc-200">性能设置</h2>
        </div>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm text-zinc-400">最大并发任务</label>
              <p className="text-[10px] text-zinc-600 mt-0.5">同时处理的最大生成任务数</p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="range"
                min={1}
                max={20}
                value={config.maxConcurrentTasks}
                onChange={(e) => handleChange('maxConcurrentTasks', parseInt(e.target.value))}
                className="w-32 accent-violet-500"
              />
              <span className="text-sm text-zinc-200 font-mono w-8 text-right">{config.maxConcurrentTasks}</span>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm text-zinc-400">任务超时时间</label>
              <p className="text-[10px] text-zinc-600 mt-0.5">超过此时间未完成的任务将自动取消</p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="range"
                min={30}
                max={600}
                step={30}
                value={config.taskTimeout}
                onChange={(e) => handleChange('taskTimeout', parseInt(e.target.value))}
                className="w-32 accent-violet-500"
              />
              <span className="text-sm text-zinc-200 font-mono w-12 text-right">{config.taskTimeout}s</span>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm text-zinc-400">日志级别</label>
              <p className="text-[10px] text-zinc-600 mt-0.5">控制台日志输出详细程度</p>
            </div>
            <select
              className="w-40 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-sm text-zinc-200 outline-none focus:border-violet-500/50 transition-colors"
              value={config.logLevel}
              onChange={(e) => handleChange('logLevel', e.target.value)}
            >
              {LOG_LEVELS.map((level) => (
                <option key={level} value={level}>{level.toUpperCase()}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* System Info */}
      <div className="bg-zinc-900/80 border border-zinc-800 rounded-xl p-5">
        <div className="flex items-center gap-2 pb-2 border-b border-zinc-800 mb-4">
          <Server className="w-4 h-4 text-zinc-500" />
          <h2 className="text-sm font-medium text-zinc-200">系统信息</h2>
        </div>
        <div className="grid grid-cols-2 gap-3 text-xs">
          {[
            { label: '版本', value: '0.1.0' },
            { label: 'Node.js', value: '20.x' },
            { label: 'Next.js', value: '14.2' },
            { label: '数据库', value: 'localStorage' },
            { label: '平台', value: typeof window !== 'undefined' ? window.navigator.platform : '-' },
            { label: '用户代理', value: typeof window !== 'undefined' ? window.navigator.userAgent.slice(0, 60) + '...' : '-' },
          ].map((item) => (
            <div key={item.label} className="flex items-center justify-between p-2.5 rounded-lg bg-zinc-800/50">
              <span className="text-zinc-500">{item.label}</span>
              <span className="text-zinc-300 font-mono">{item.value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Unsaved indicator */}
      {hasChanges && (
        <div className="bg-amber-500/5 border border-amber-500/20 rounded-xl px-4 py-3 text-xs text-amber-400 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          有未保存的更改，请点击"保存设置"使配置生效
        </div>
      )}

      <div className="text-center text-xs text-zinc-700 pt-2">
        所有设置保存在浏览器本地存储 (localStorage)
      </div>
    </div>
  );
}
