'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Sparkles, UserPlus, Camera, Type, List } from 'lucide-react';

export interface SlashCommand {
  name: string;
  label: string;
  icon: React.ReactNode;
  description: string;
  handler: () => void;
}

interface SlashCommandMenuProps {
  items: SlashCommand[];
  command: (props: { editor: any; range: any }) => void;
  editor: any;
  range: any;
  query: string;
}

export function SlashCommandMenu({
  items,
  command,
  editor,
  range,
  query,
}: SlashCommandMenuProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  const filteredItems = items.filter((item) =>
    item.label.toLowerCase().includes(query.toLowerCase())
  );

  // Keyboard navigation
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((i) => (i + 1) % filteredItems.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex(
          (i) => (i - 1 + filteredItems.length) % filteredItems.length
        );
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (filteredItems[selectedIndex]) {
          filteredItems[selectedIndex].handler();
        }
      }
    };

    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [filteredItems, selectedIndex]);

  if (filteredItems.length === 0) return null;

  return (
    <div
      ref={listRef}
      className="w-72 bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl overflow-hidden"
    >
      <div className="px-3 py-2 text-[10px] text-zinc-500 uppercase tracking-wider border-b border-zinc-800">
        AI 命令
      </div>
      <div className="py-1 max-h-64 overflow-y-auto">
        {filteredItems.map((item, i) => (
          <button
            key={item.name}
            className={`w-full flex items-start gap-3 px-3 py-2.5 text-left transition-colors ${
              i === selectedIndex
                ? 'bg-violet-500/10 text-violet-300'
                : 'text-zinc-300 hover:bg-zinc-800'
            }`}
            onMouseEnter={() => setSelectedIndex(i)}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              item.handler();
            }}
          >
            <span className="mt-0.5 flex-shrink-0 w-5 h-5 flex items-center justify-center rounded bg-zinc-800">
              {item.icon}
            </span>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium">{item.label}</div>
              <div className="text-[11px] text-zinc-500 truncate">
                {item.description}
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
