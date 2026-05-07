'use client';

import React, { useCallback } from 'react';
import { Plus, Trash2, GripVertical } from 'lucide-react';
import { useCanvasStore } from '@/hooks/useCanvasStore';
import type { ScriptRowData, ScriptTableData } from '@/types/nodes';
import { defaultScriptRow } from '@/types/nodes';

interface ScriptNodeTableProps {
  nodeId: string;
  data: ScriptTableData;
}

const SHOT_TYPES = [
  { value: 'ECU', label: '极特写' },
  { value: 'CU', label: '特写' },
  { value: 'MCU', label: '中近景' },
  { value: 'MS', label: '中景' },
  { value: 'MLS', label: '中远景' },
  { value: 'LS', label: '远景' },
  { value: 'ELS', label: '大远景' },
];

const CAMERA_MOVES = [
  { value: '', label: '无' },
  { value: 'static', label: '固定' },
  { value: 'zoom_in', label: '推进' },
  { value: 'zoom_out', label: '拉远' },
  { value: 'pan_left', label: '左摇' },
  { value: 'pan_right', label: '右摇' },
  { value: 'tilt_up', label: '上摇' },
  { value: 'tilt_down', label: '下摇' },
  { value: 'tracking', label: '跟拍' },
  { value: 'handheld', label: '手持' },
  { value: 'aerial', label: '航拍' },
  { value: 'orbit', label: '环绕' },
];

const COLUMNS = [
  { key: 'duration', label: '时长', width: 'w-14' },
  { key: 'visualDesc', label: '画面描述', width: 'flex-1', minWidth: '120px' },
  { key: 'character', label: '角色', width: 'w-20' },
  { key: 'shotType', label: '景别', width: 'w-16' },
  { key: 'cameraMove', label: '运镜', width: 'w-20' },
  { key: 'dialogue', label: '对白', width: 'w-24' },
  { key: 'emotion', label: '情绪', width: 'w-16' },
  { key: 'prompt', label: 'Prompt', width: 'hidden lg:table-cell w-32' },
];

export function ScriptNodeTable({ nodeId, data }: ScriptNodeTableProps) {
  const updateNodeData = useCanvasStore((s) => s.updateNodeData);
  const rows = data?.rows || [];

  const updateRow = useCallback(
    (rowId: string, field: keyof ScriptRowData, value: any) => {
      const updatedRows = rows.map((row) =>
        row.id === rowId ? { ...row, [field]: value } : row
      );
      updateNodeData(nodeId, { rows: updatedRows });
    },
    [rows, nodeId, updateNodeData]
  );

  const addRow = useCallback(() => {
    const newRow: ScriptRowData = {
      id: `shot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ...defaultScriptRow,
    };
    updateNodeData(nodeId, { rows: [...rows, newRow] });
  }, [rows, nodeId, updateNodeData]);

  const deleteRow = useCallback(
    (rowId: string) => {
      updateNodeData(nodeId, { rows: rows.filter((r) => r.id !== rowId) });
    },
    [rows, nodeId, updateNodeData]
  );

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-[11px] border-collapse">
        <thead>
          <tr className="text-zinc-500 border-b border-zinc-800">
            <th className="w-6 p-1"></th>
            {COLUMNS.map((col) => (
              <th
                key={col.key}
                className={`p-1.5 text-left font-medium ${col.width} ${col.minWidth ? `min-w-[${col.minWidth}]` : ''}`}
              >
                {col.label}
              </th>
            ))}
            <th className="w-8 p-1"></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-800/50">
          {rows.length === 0 ? (
            <tr>
              <td colSpan={COLUMNS.length + 2} className="text-center py-8 text-zinc-600">
                暂无分镜，点击下方按钮添加
              </td>
            </tr>
          ) : (
            rows.map((row, i) => (
              <tr key={row.id} className="hover:bg-zinc-800/30 transition-colors group">
                <td className="p-1 text-zinc-600 text-[10px] text-center">
                  {i + 1}
                </td>
                <td className="p-1">
                  <input
                    type="number"
                    value={row.duration}
                    onChange={(e) => updateRow(row.id, 'duration', Math.max(0.5, Number(e.target.value)))}
                    className="w-full bg-transparent border-none focus:ring-0 text-center text-zinc-300 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    min={0.5}
                    max={60}
                    step={0.5}
                  />
                </td>
                <td className="p-1 min-w-[120px]">
                  <input
                    value={row.visualDesc}
                    onChange={(e) => updateRow(row.id, 'visualDesc', e.target.value)}
                    className="w-full bg-transparent border border-transparent hover:border-zinc-700 focus:border-violet-500/50 rounded px-1.5 py-1 text-zinc-300 outline-none transition-colors"
                    placeholder="描述画面..."
                  />
                </td>
                <td className="p-1">
                  <input
                    value={row.character}
                    onChange={(e) => updateRow(row.id, 'character', e.target.value)}
                    className="w-full bg-transparent border border-transparent hover:border-zinc-700 focus:border-violet-500/50 rounded px-1.5 py-1 text-zinc-300 outline-none transition-colors"
                    placeholder="角色"
                  />
                </td>
                <td className="p-1">
                  <select
                    value={row.shotType}
                    onChange={(e) => updateRow(row.id, 'shotType', e.target.value)}
                    className="w-full bg-transparent text-zinc-300 border border-transparent hover:border-zinc-700 focus:border-violet-500/50 rounded px-1 py-1 outline-none text-[10px]"
                  >
                    {SHOT_TYPES.map((st) => (
                      <option key={st.value} value={st.value} className="bg-zinc-900">
                        {st.label}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="p-1">
                  <select
                    value={row.cameraMove}
                    onChange={(e) => updateRow(row.id, 'cameraMove', e.target.value)}
                    className="w-full bg-transparent text-zinc-300 border border-transparent hover:border-zinc-700 focus:border-violet-500/50 rounded px-1 py-1 outline-none text-[10px]"
                  >
                    {CAMERA_MOVES.map((cm) => (
                      <option key={cm.value} value={cm.value} className="bg-zinc-900">
                        {cm.label}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="p-1">
                  <input
                    value={row.dialogue}
                    onChange={(e) => updateRow(row.id, 'dialogue', e.target.value)}
                    className="w-full bg-transparent border border-transparent hover:border-zinc-700 focus:border-violet-500/50 rounded px-1.5 py-1 text-zinc-300 outline-none transition-colors"
                    placeholder="对白..."
                  />
                </td>
                <td className="p-1">
                  <input
                    value={row.emotion}
                    onChange={(e) => updateRow(row.id, 'emotion', e.target.value)}
                    className="w-full bg-transparent border border-transparent hover:border-zinc-700 focus:border-violet-500/50 rounded px-1.5 py-1 text-zinc-300 outline-none transition-colors"
                    placeholder="情绪"
                  />
                </td>
                <td className="p-1 hidden lg:table-cell">
                  <input
                    value={row.prompt}
                    onChange={(e) => updateRow(row.id, 'prompt', e.target.value)}
                    className="w-full bg-transparent border border-transparent hover:border-zinc-700 focus:border-violet-500/50 rounded px-1.5 py-1 text-zinc-400 outline-none transition-colors text-[10px]"
                    placeholder="auto"
                  />
                </td>
                <td className="p-1">
                  <button
                    onClick={() => deleteRow(row.id)}
                    className="p-1 rounded opacity-0 group-hover:opacity-100 hover:bg-red-500/10 transition-all"
                  >
                    <Trash2 className="w-3 h-3 text-zinc-600 hover:text-red-400" />
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      {/* Add row button */}
      <button
        onClick={addRow}
        className="flex items-center gap-1.5 mt-2 px-3 py-1.5 text-[11px] text-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/5 rounded-lg transition-colors w-full"
      >
        <Plus className="w-3 h-3" />
        添加分镜
      </button>

      {/* Summary bar */}
      {rows.length > 0 && (
        <div className="flex items-center gap-3 mt-2 pt-2 border-t border-zinc-800/50 text-[10px] text-zinc-600">
          <span>{rows.length} 个分镜</span>
          <span>总时长: {rows.reduce((sum, r) => sum + r.duration, 0).toFixed(1)}s</span>
        </div>
      )}
    </div>
  );
}
