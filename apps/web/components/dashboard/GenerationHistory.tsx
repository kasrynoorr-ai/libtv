'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  FileText,
  Image as ImageIcon,
  Video,
  AudioWaveform,
  CheckCircle2,
  AlertCircle,
  Loader2,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';

export interface GenRecord {
  id: string;
  type: 'image' | 'video' | 'audio' | 'text';
  prompt: string;
  model: string;
  status: 'completed' | 'processing' | 'failed';
  createdAt: string;
  duration: number;
  url?: string | null;
}

const STORAGE_KEY = 'libtv_gen_history';

function loadHistory(): GenRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveHistory(records: GenRecord[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {}
}

/** Add a new generation record (call this from generation endpoints) */
export function addGenerationRecord(record: Omit<GenRecord, 'id'>) {
  const newRecord: GenRecord = {
    ...record,
    id: `gen-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  };
  const existing = loadHistory();
  saveHistory([newRecord, ...existing]);
}

/** Update a record's status (call this on completion/failure) */
export function updateGenRecord(id: string, updates: Partial<GenRecord>) {
  const records = loadHistory();
  const idx = records.findIndex((r) => r.id === id);
  if (idx >= 0) {
    records[idx] = { ...records[idx], ...updates };
    saveHistory(records);
  }
}

interface GenerationHistoryProps {
  /** Optional external records — if not provided, uses localStorage */
  records?: GenRecord[];
  /** Custom class name */
  className?: string;
}

export function GenerationHistory({ records: externalRecords, className = '' }: GenerationHistoryProps) {
  const [records, setRecords] = useState<GenRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchHistory = useCallback(() => {
    setLoading(true);
    if (externalRecords) {
      setRecords(externalRecords);
    } else {
      setRecords(loadHistory());
    }
    setLoading(false);
  }, [externalRecords]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const handleClear = useCallback(() => {
    if (!confirm('确定要清空所有生成记录吗？此操作不可撤销。')) return;
    saveHistory([]);
    setRecords([]);
    setMessage({ type: 'success', text: '生成记录已清空' });
  }, []);

  const handleDeleteRecord = useCallback((id: string) => {
    const updated = records.filter((r) => r.id !== id);
    setRecords(updated);
    saveHistory(updated);
  }, [records]);

  const filtered = filter === 'all'
    ? records
    : records.filter((r) => r.type === filter);

  const typeCounts = {
    all: records.length,
    image: records.filter((r) => r.type === 'image').length,
    video: records.filter((r) => r.type === 'video').length,
    audio: records.filter((r) => r.type === 'audio').length,
    text: records.filter((r) => r.type === 'text').length,
  };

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
          <h1 className="text-lg font-semibold text-zinc-100">生成记录</h1>
          <p className="text-sm text-zinc-500 mt-0.5">
            所有通过模型生成的内容都会记录在这里
          </p>
        </div>
        <div className="flex items-center gap-2">
          {records.length > 0 && (
            <button
              onClick={handleClear}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg bg-zinc-800 text-zinc-400 hover:bg-zinc-700 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              清空记录
            </button>
          )}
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

      {/* Stats cards */}
      <div className="grid grid-cols-5 gap-3">
        {[
          { key: 'all', label: '全部', count: typeCounts.all, color: 'text-zinc-100', bg: 'bg-zinc-800' },
          { key: 'image', label: '图片', count: typeCounts.image, color: 'text-cyan-400', bg: 'bg-cyan-500/10' },
          { key: 'video', label: '视频', count: typeCounts.video, color: 'text-violet-400', bg: 'bg-violet-500/10' },
          { key: 'audio', label: '音频', count: typeCounts.audio, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
          { key: 'text', label: '文本', count: typeCounts.text, color: 'text-amber-400', bg: 'bg-amber-500/10' },
        ].map((item) => (
          <button
            key={item.key}
            onClick={() => setFilter(item.key)}
            className={`bg-zinc-900/50 border rounded-xl px-4 py-3 text-left transition-all ${
              filter === item.key
                ? 'border-violet-500/50 ring-1 ring-violet-500/20'
                : 'border-zinc-800 hover:border-zinc-700'
            }`}
          >
            <p className="text-[11px] text-zinc-500">{item.label}</p>
            <p className={`text-xl font-semibold mt-1 ${filter === item.key ? 'text-violet-400' : item.color}`}>
              {item.count}
            </p>
          </button>
        ))}
      </div>

      {/* Filter tabs */}
      <div className="flex items-center gap-2 border-b border-zinc-800 pb-3">
        {[
          { key: 'all', label: '全部', icon: FileText },
          { key: 'image', label: '图片', icon: ImageIcon },
          { key: 'video', label: '视频', icon: Video },
          { key: 'audio', label: '音频', icon: AudioWaveform },
          { key: 'text', label: '文本', icon: FileText },
        ].map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg transition-colors ${
              filter === key
                ? 'bg-violet-500/10 text-violet-400'
                : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
        <div className="flex-1" />
        <button
          onClick={fetchHistory}
          className="p-1.5 hover:bg-zinc-800 rounded-lg transition-colors"
          title="刷新"
        >
          <RefreshCw className="w-3.5 h-3.5 text-zinc-500" />
        </button>
      </div>

      {/* Record list */}
      {filtered.length === 0 ? (
        <div className="bg-zinc-900/50 border border-dashed border-zinc-800 rounded-xl p-12 text-center">
          <FileText className="w-12 h-12 text-zinc-700 mx-auto mb-3" />
          <p className="text-sm text-zinc-500">暂无生成记录</p>
          <p className="text-xs text-zinc-600 mt-1">
            在创作台使用模型生成内容后，记录将自动保存在这里
          </p>
        </div>
      ) : (
        <div className="bg-zinc-900/80 border border-zinc-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-zinc-500 border-b border-zinc-800 bg-zinc-900/50">
                  <th className="text-left px-4 py-2.5 font-medium">类型</th>
                  <th className="text-left px-4 py-2.5 font-medium">提示词</th>
                  <th className="text-left px-4 py-2.5 font-medium">模型</th>
                  <th className="text-left px-4 py-2.5 font-medium">状态</th>
                  <th className="text-left px-4 py-2.5 font-medium">耗时</th>
                  <th className="text-left px-4 py-2.5 font-medium">时间</th>
                  <th className="text-left px-4 py-2.5 font-medium w-10"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr key={item.id} className="border-b border-zinc-800/50 hover:bg-zinc-800/30 group">
                    <td className="px-4 py-3">
                      <span className="flex items-center gap-1.5">
                        {item.type === 'image' && <ImageIcon className="w-3.5 h-3.5 text-cyan-400" />}
                        {item.type === 'video' && <Video className="w-3.5 h-3.5 text-violet-400" />}
                        {item.type === 'audio' && <AudioWaveform className="w-3.5 h-3.5 text-emerald-400" />}
                        {item.type === 'text' && <FileText className="w-3.5 h-3.5 text-amber-400" />}
                        <span className="text-zinc-300 capitalize">{item.type === 'text' ? '文本' : item.type}</span>
                      </span>
                    </td>
                    <td className="px-4 py-3 text-zinc-400 max-w-[240px] truncate">{item.prompt}</td>
                    <td className="px-4 py-3 text-zinc-500">{item.model}</td>
                    <td className="px-4 py-3">
                      {item.status === 'completed' ? (
                        <span className="flex items-center gap-1 text-emerald-400">
                          <CheckCircle2 className="w-3 h-3" /> 完成
                        </span>
                      ) : item.status === 'processing' ? (
                        <span className="flex items-center gap-1 text-amber-400">
                          <Loader2 className="w-3 h-3 animate-spin" /> 处理中
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-red-400">
                          <AlertCircle className="w-3 h-3" /> 失败
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-zinc-500 font-mono text-xs">
                      {item.duration ? `${item.duration}s` : '-'}
                    </td>
                    <td className="px-4 py-3 text-zinc-500 text-xs">
                      {new Date(item.createdAt).toLocaleString('zh-CN')}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => handleDeleteRecord(item.id)}
                        className="p-1 rounded hover:bg-red-500/10 opacity-0 group-hover:opacity-100 transition-all"
                        title="删除记录"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-zinc-500 hover:text-red-400" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="text-center text-xs text-zinc-700 pt-2">
        记录保存在浏览器本地存储 (localStorage)
      </div>
    </div>
  );
}
