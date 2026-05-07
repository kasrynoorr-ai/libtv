'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Key,
  Plus,
  Copy,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Eye,
  EyeOff,
  X,
  RefreshCw,
} from 'lucide-react';

interface ApiKeyEntry {
  id: string;
  name: string;
  key: string;
  created: string;
  lastUsed: string;
  status: 'active' | 'revoked';
}

const STORAGE_KEY_KEYS = 'libtv_api_keys';

function loadKeys(): ApiKeyEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY_KEYS);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveKeys(keys: ApiKeyEntry[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY_KEYS, JSON.stringify(keys));
  } catch {}
}

function generateKey(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let result = 'sk-libtv-';
  for (let i = 0; i < 40; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export function ApiKeyManager() {
  const [keys, setKeys] = useState<ApiKeyEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNewForm, setShowNewForm] = useState(false);
  const [newKeyName, setNewKeyName] = useState('');
  const [newKeyResult, setNewKeyResult] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [revealedKeys, setRevealedKeys] = useState<Record<string, boolean>>({});
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    setKeys(loadKeys());
    setLoading(false);
  }, []);

  const handleCreate = useCallback(() => {
    const name = newKeyName.trim() || `密钥 ${keys.length + 1}`;
    const newKey: ApiKeyEntry = {
      id: `key-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      key: generateKey(),
      created: new Date().toISOString(),
      lastUsed: '从未使用',
      status: 'active',
    };
    const updated = [newKey, ...keys];
    setKeys(updated);
    saveKeys(updated);
    setNewKeyResult(newKey.key);
    setNewKeyName('');
    setShowNewForm(false);
    setMessage({ type: 'success', text: `密钥 "${name}" 已创建` });
  }, [keys, newKeyName]);

  const handleRevoke = useCallback((id: string) => {
    if (!confirm('确定要吊销此密钥吗？此操作不可撤销。')) return;
    const updated = keys.map((k) =>
      k.id === id ? { ...k, status: 'revoked' as const } : k,
    );
    setKeys(updated);
    saveKeys(updated);
    setMessage({ type: 'success', text: '密钥已吊销' });
  }, [keys]);

  const handleDelete = useCallback((id: string) => {
    if (!confirm('确定要永久删除此密钥吗？')) return;
    const updated = keys.filter((k) => k.id !== id);
    setKeys(updated);
    saveKeys(updated);
    setMessage({ type: 'success', text: '密钥已永久删除' });
  }, [keys]);

  const handleCopy = async (key: string, id: string) => {
    try {
      await navigator.clipboard.writeText(key);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setMessage({ type: 'error', text: '复制失败，请手动复制' });
    }
  };

  const activeCount = keys.filter((k) => k.status === 'active').length;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 text-zinc-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-zinc-100">API 密钥管理</h1>
          <p className="text-sm text-zinc-500 mt-0.5">
            管理 API 访问密钥，创建、吊销和删除密钥
          </p>
        </div>
        <button
          onClick={() => { setShowNewForm(true); setNewKeyResult(null); }}
          className="flex items-center gap-1.5 px-4 py-2 text-xs rounded-lg bg-violet-500/10 text-violet-400 hover:bg-violet-500/20 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          创建新密钥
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

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl px-4 py-3">
          <p className="text-[11px] text-zinc-500">密钥总数</p>
          <p className="text-xl font-semibold text-zinc-100 mt-1">{keys.length}</p>
        </div>
        <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl px-4 py-3">
          <p className="text-[11px] text-zinc-500">活跃密钥</p>
          <p className="text-xl font-semibold text-emerald-400 mt-1">{activeCount}</p>
        </div>
        <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl px-4 py-3">
          <p className="text-[11px] text-zinc-500">已吊销</p>
          <p className="text-xl font-semibold text-red-400 mt-1">{keys.length - activeCount}</p>
        </div>
      </div>

      {/* Create form */}
      {showNewForm && (
        <div className="bg-zinc-900/80 border border-zinc-800 rounded-xl p-4 space-y-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-violet-500/10 flex items-center justify-center">
              <Plus className="w-4 h-4 text-violet-400" />
            </div>
            <span className="text-sm font-medium text-zinc-200">创建新密钥</span>
          </div>
          <div className="flex gap-2">
            <input
              className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-200 outline-none focus:border-violet-500/50 transition-colors"
              value={newKeyName}
              onChange={(e) => setNewKeyName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
              placeholder="密钥名称（如：开发环境、生产环境）"
              autoFocus
            />
            <button
              onClick={handleCreate}
              className="px-4 py-2 text-xs rounded-lg bg-violet-500/10 text-violet-400 hover:bg-violet-500/20 transition-colors"
            >
              生成
            </button>
            <button
              onClick={() => { setShowNewForm(false); setNewKeyResult(null); }}
              className="px-4 py-2 text-xs rounded-lg bg-zinc-800 text-zinc-400 hover:bg-zinc-700 transition-colors"
            >
              取消
            </button>
          </div>

          {/* Show newly created key once */}
          {newKeyResult && (
            <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-3">
              <p className="text-xs text-amber-400 font-medium mb-1.5 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5" />
                请立即复制此密钥，关闭后无法再次查看
              </p>
              <div className="flex items-center gap-2">
                <code className="flex-1 text-xs text-zinc-200 bg-zinc-800 px-3 py-2 rounded font-mono break-all">
                  {newKeyResult}
                </code>
                <button
                  onClick={() => handleCopy(newKeyResult, '__new__')}
                  className="shrink-0 p-2 hover:bg-zinc-800 rounded-lg transition-colors"
                >
                  {copiedId === '__new__' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Copy className="w-4 h-4 text-zinc-500" />
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Key list */}
      {keys.length === 0 ? (
        <div className="bg-zinc-900/50 border border-dashed border-zinc-800 rounded-xl p-8 text-center">
          <Key className="w-10 h-10 text-zinc-700 mx-auto mb-3" />
          <p className="text-sm text-zinc-500">暂无 API 密钥</p>
          <p className="text-xs text-zinc-600 mt-1">点击"创建新密钥"生成第一个密钥</p>
        </div>
      ) : (
        <div className="space-y-3">
          {keys.map((entry) => {
            const isActive = entry.status === 'active';
            const isRevealed = revealedKeys[entry.id];
            return (
              <div
                key={entry.id}
                className={`bg-zinc-900/80 border rounded-xl p-4 transition-all ${
                  isActive ? 'border-zinc-800' : 'border-zinc-800/50 opacity-60'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                      isActive ? 'bg-cyan-500/10' : 'bg-zinc-800'
                    }`}>
                      <Key className={`w-4 h-4 ${isActive ? 'text-cyan-400' : 'text-zinc-500'}`} />
                    </div>
                    <div>
                      <h3 className="text-sm font-medium text-zinc-200">{entry.name}</h3>
                      <div className="flex items-center gap-2 mt-0.5">
                        {isRevealed ? (
                          <code className="text-xs text-zinc-400 font-mono">{entry.key}</code>
                        ) : (
                          <code className="text-xs text-zinc-500 font-mono">
                            {entry.key.slice(0, 20)}...
                          </code>
                        )}
                        <button
                          onClick={() => setRevealedKeys((prev) => ({ ...prev, [entry.id]: !isRevealed }))}
                          className="p-0.5 hover:bg-zinc-800 rounded"
                        >
                          {isRevealed ? (
                            <EyeOff className="w-3 h-3 text-zinc-500" />
                          ) : (
                            <Eye className="w-3 h-3 text-zinc-500" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleCopy(entry.key, entry.id)}
                      className="p-2 hover:bg-zinc-800 rounded-lg transition-colors"
                      title="复制密钥"
                    >
                      {copiedId === entry.id ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <Copy className="w-4 h-4 text-zinc-500" />
                      )}
                    </button>
                    {isActive ? (
                      <button
                        onClick={() => handleRevoke(entry.id)}
                        className="p-2 hover:bg-red-500/10 rounded-lg transition-colors"
                        title="吊销密钥"
                      >
                        <Trash2 className="w-4 h-4 text-zinc-500 hover:text-red-400" />
                      </button>
                    ) : (
                      <button
                        onClick={() => handleDelete(entry.id)}
                        className="p-2 hover:bg-zinc-800 rounded-lg transition-colors"
                        title="永久删除"
                      >
                        <X className="w-4 h-4 text-zinc-500 hover:text-zinc-300" />
                      </button>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-4 text-xs text-zinc-500">
                  <span>创建于 {new Date(entry.created).toLocaleString('zh-CN')}</span>
                  <span>最后使用 {entry.lastUsed}</span>
                  <span className={isActive ? 'text-emerald-400' : 'text-red-400'}>
                    &#9679; {isActive ? '有效' : '已吊销'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="text-center text-xs text-zinc-700 pt-2">
        密钥数据保存在浏览器本地存储 (localStorage)
      </div>
    </div>
  );
}
