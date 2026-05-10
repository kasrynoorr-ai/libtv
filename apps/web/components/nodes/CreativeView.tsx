'use client';

import React, { useState } from 'react';
import {
  Palette,
  Image as ImageIcon,
  User,
  MapPin,
  Tag,
  Plus,
  X,
  Sparkles,
  FileText,
  Download,
  Sun,
  Moon,
} from 'lucide-react';

interface CreativeElement {
  id: string;
  type: 'mood' | 'reference' | 'character' | 'location' | 'note';
  title: string;
  description?: string;
  imageUrl?: string;
  tags?: string[];
  color?: string;
}

interface CreativeViewProps {
  /** Scene number to focus on (optional) */
  sceneNumber?: number;
  /** Whether this is editable */
  editable?: boolean;
  /** External creative elements */
  elements?: CreativeElement[];
  onElementsChange?: (elements: CreativeElement[]) => void;
  /** Script metadata for context */
  metadata?: {
    genre?: string;
    tone?: string;
    duration?: number;
  };
}

const DEFAULT_ELEMENTS: CreativeElement[] = [
  {
    id: 'mood-1',
    type: 'mood',
    title: '整体氛围',
    description: '悬疑紧张，暗色调为主，带有科技感蓝紫色光效',
    color: '#7c3aed',
    tags: ['悬疑', '赛博朋克', '夜景'],
  },
  {
    id: 'note-1',
    type: 'note',
    title: '视觉风格说明',
    description: '参考《银翼杀手2049》的视觉风格，结合东方美学的构图。主要色调为靛蓝和霓虹紫。',
    tags: ['Blade Runner', 'Neo-Noir', '东方美学'],
  },
];

const TYPE_CONFIG = {
  mood: { label: '情绪板', icon: Palette, color: 'violet' },
  reference: { label: '参考图', icon: ImageIcon, color: 'cyan' },
  character: { label: '角色设定', icon: User, color: 'pink' },
  location: { label: '场景设定', icon: MapPin, color: 'emerald' },
  note: { label: '创作笔记', icon: FileText, color: 'amber' },
};

// Static Tailwind color classes — avoids JIT dynamic class bug
const ICON_COLORS: Record<string, string> = {
  violet: 'text-violet-400',
  cyan: 'text-cyan-400',
  pink: 'text-pink-400',
  emerald: 'text-emerald-400',
  amber: 'text-amber-400',
};

const SUGGESTED_TAGS = [
  '悬疑', '科幻', '古装', '都市', '青春', '动作',
  '赛博朋克', '暗黑', '明亮', '暖色调', '冷色调',
  '高对比度', '柔光', '手持摄影', '航拍',
];

export function CreativeView({
  sceneNumber,
  editable = false,
  elements: externalElements,
  onElementsChange,
  metadata,
}: CreativeViewProps) {
  const [localElements, setLocalElements] = useState<CreativeElement[]>(DEFAULT_ELEMENTS);
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [editingNote, setEditingNote] = useState<string | null>(null);

  const elements = externalElements || localElements;
  const setElements = onElementsChange || setLocalElements;

  const handleDelete = (id: string) => {
    setElements(elements.filter((e) => e.id !== id));
  };

  const handleAddTag = (elementId: string, tag: string) => {
    setElements(
      elements.map((e) =>
        e.id === elementId
          ? { ...e, tags: [...(e.tags || []), tag] }
          : e,
      ),
    );
  };

  const handleRemoveTag = (elementId: string, tag: string) => {
    setElements(
      elements.map((e) =>
        e.id === elementId
          ? { ...e, tags: (e.tags || []).filter((t) => t !== tag) }
          : e,
      ),
    );
  };

  const addNewElement = (type: CreativeElement['type']) => {
    const newEl: CreativeElement = {
      id: `${type}-${Date.now()}`,
      type,
      title: getDefaultTitle(type),
      description: '',
      tags: [],
    };
    setElements([...elements, newEl]);
    setShowAddMenu(false);
  };

  const groupedByType = {
    mood: elements.filter((e) => e.type === 'mood'),
    reference: elements.filter((e) => e.type === 'reference'),
    character: elements.filter((e) => e.type === 'character'),
    location: elements.filter((e) => e.type === 'location'),
    note: elements.filter((e) => e.type === 'note'),
  };

  // If no external elements and no custom ones added yet, show empty state
  const hasContent = elements.length > 0 && elements !== DEFAULT_ELEMENTS
    ? true
    : elements.length > 0;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Palette className="w-4 h-4 text-violet-400" />
          <span className="text-xs font-medium text-zinc-300">创意视图</span>
          {sceneNumber && (
            <span className="text-[10px] text-zinc-600">场景 S{String(sceneNumber).padStart(2, '0')}</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {editable && (
            <div className="relative">
              <button
                onClick={() => setShowAddMenu(!showAddMenu)}
                className="flex items-center gap-1 text-[10px] px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-zinc-200 transition-colors"
              >
                <Plus className="w-3 h-3" /> 添加
              </button>
              {showAddMenu && (
                <div className="absolute right-0 top-full mt-1 w-40 bg-zinc-800 border border-zinc-700 rounded-lg shadow-xl z-50 py-1">
                  {Object.entries(TYPE_CONFIG).map(([type, cfg]) => {
                    const Icon = cfg.icon;
                    return (
                      <button
                        key={type}
                        onClick={() => addNewElement(type as CreativeElement['type'])}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs text-zinc-300 hover:bg-zinc-700 transition-colors"
                      >
                        <Icon className={`w-3.5 h-3.5 ${ICON_COLORS[cfg.color] || 'text-violet-400'}`} />
                        {cfg.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Metadata summary */}
      {metadata && (
        <div className="flex flex-wrap gap-2">
          {metadata.genre && (
            <span className="text-[10px] px-2 py-1 rounded-full bg-violet-500/10 text-violet-400">
              {metadata.genre}
            </span>
          )}
          {metadata.tone && (
            <span className="text-[10px] px-2 py-1 rounded-full bg-cyan-500/10 text-cyan-400">
              {metadata.tone}
            </span>
          )}
          {metadata.duration && (
            <span className="text-[10px] px-2 py-1 rounded-full bg-zinc-800 text-zinc-500">
              ~{metadata.duration}s
            </span>
          )}
        </div>
      )}

      {/* Empty state */}
      {!hasContent && (
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <Palette className="w-8 h-8 text-zinc-700 mb-3" />
          <p className="text-xs text-zinc-500 mb-1">暂无创意设定</p>
          <p className="text-[10px] text-zinc-600">
            添加情绪板、参考图、角色设定等来构建视觉风格
          </p>
        </div>
      )}

      {/* Content sections */}
      <div className="space-y-4">
        {/* Mood Boards */}
        {groupedByType.mood.length > 0 && (
          <Section title="情绪板" icon={Palette} color="violet">
            <div className="grid grid-cols-2 gap-2">
              {groupedByType.mood.map((el) => (
                <ElementCard
                  key={el.id}
                  element={el}
                  editable={editable}
                  onDelete={handleDelete}
                  onAddTag={(tag) => handleAddTag(el.id, tag)}
                  onRemoveTag={(tag) => handleRemoveTag(el.id, tag)}
                  onEditDescription={(desc) => {
                    setElements(elements.map((e) => e.id === el.id ? { ...e, description: desc } : e));
                  }}
                />
              ))}
            </div>
          </Section>
        )}

        {/* References */}
        {groupedByType.reference.length > 0 && (
          <Section title="参考图" icon={ImageIcon} color="cyan">
            <div className="grid grid-cols-3 gap-2">
              {groupedByType.reference.map((el) => (
                <div key={el.id} className="bg-zinc-800/50 border border-zinc-700/50 rounded-lg p-2">
                  <div className="aspect-video bg-zinc-800 rounded flex items-center justify-center mb-1">
                    <ImageIcon className="w-6 h-6 text-zinc-700" />
                  </div>
                  <p className="text-[10px] text-zinc-400 truncate">{el.title}</p>
                  {el.tags && el.tags.length > 0 && (
                    <div className="flex flex-wrap gap-0.5 mt-1">
                      {el.tags.map((tag) => (
                        <span key={tag} className="text-[8px] px-1 py-0.5 rounded bg-zinc-800 text-zinc-500">
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Section>
        )}

        {/* Characters */}
        {groupedByType.character.length > 0 && (
          <Section title="角色设定" icon={User} color="pink">
            <div className="grid grid-cols-2 gap-2">
              {groupedByType.character.map((el) => (
                <div key={el.id} className="bg-zinc-800/50 border border-zinc-700/50 rounded-lg p-3">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-8 h-8 rounded-full bg-zinc-700 flex items-center justify-center">
                      <User className="w-4 h-4 text-zinc-400" />
                    </div>
                    <span className="text-xs font-medium text-zinc-300">{el.title}</span>
                  </div>
                  {el.description && (
                    <p className="text-[10px] text-zinc-500 leading-relaxed mb-2">{el.description}</p>
                  )}
                  {el.tags && (
                    <div className="flex flex-wrap gap-1">
                      {el.tags.map((tag) => (
                        <span key={tag} className="text-[8px] px-1.5 py-0.5 rounded bg-pink-500/10 text-pink-400">
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Section>
        )}

        {/* Locations */}
        {groupedByType.location.length > 0 && (
          <Section title="场景设定" icon={MapPin} color="emerald">
            <div className="grid grid-cols-2 gap-2">
              {groupedByType.location.map((el) => (
                <div key={el.id} className="bg-zinc-800/50 border border-zinc-700/50 rounded-lg p-3">
                  <div className="flex items-center gap-2 mb-1">
                    <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-xs font-medium text-zinc-300">{el.title}</span>
                  </div>
                  {el.description && (
                    <p className="text-[10px] text-zinc-500 leading-relaxed">{el.description}</p>
                  )}
                </div>
              ))}
            </div>
          </Section>
        )}

        {/* Notes */}
        {groupedByType.note.length > 0 && (
          <Section title="创作笔记" icon={FileText} color="amber">
            <div className="space-y-2">
              {groupedByType.note.map((el) => (
                <div key={el.id} className="bg-zinc-800/30 border border-zinc-700/30 rounded-lg p-3">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-medium text-zinc-300">{el.title}</span>
                    {editable && (
                      <button
                        onClick={() => handleDelete(el.id)}
                        className="p-0.5 hover:bg-zinc-700 rounded"
                      >
                        <X className="w-3 h-3 text-zinc-600" />
                      </button>
                    )}
                  </div>
                  <p className="text-[10px] text-zinc-500 leading-relaxed">{el.description}</p>
                  {el.tags && el.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {el.tags.map((tag) => (
                        <span key={tag} className="text-[8px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400">
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Section>
        )}
      </div>
    </div>
  );
}

// ─── Sub-components ────────────────────────────────────────────────────

function Section({
  title,
  icon: Icon,
  color,
  children,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex items-center gap-1.5 mb-2">
        <Icon className={`w-3.5 h-3.5 ${ICON_COLORS[color] || 'text-violet-400'}`} />
        <span className="text-[10px] font-medium text-zinc-500 uppercase tracking-wider">{title}</span>
      </div>
      {children}
    </div>
  );
}

function ElementCard({
  element,
  editable,
  onDelete,
  onAddTag,
  onRemoveTag,
  onEditDescription,
}: {
  element: CreativeElement;
  editable: boolean;
  onDelete: (id: string) => void;
  onAddTag: (tag: string) => void;
  onRemoveTag: (tag: string) => void;
  onEditDescription: (desc: string) => void;
}) {
  const [showTagInput, setShowTagInput] = useState(false);
  const [tagInput, setTagInput] = useState('');

  const colorMap: Record<string, string> = {
    violet: 'bg-violet-500/10 border-violet-500/20',
    cyan: 'bg-cyan-500/10 border-cyan-500/20',
    pink: 'bg-pink-500/10 border-pink-500/20',
    emerald: 'bg-emerald-500/10 border-emerald-500/20',
    amber: 'bg-amber-500/10 border-amber-500/20',
  };

  // Color indicator
  const colorDot = element.color && (
    <div
      className="w-3 h-3 rounded-full shrink-0"
      style={{ backgroundColor: element.color }}
    />
  );

  return (
    <div className={`rounded-lg border p-3 ${colorMap.violet} relative group`}>
      {/* Delete button */}
      {editable && (
        <button
          onClick={() => onDelete(element.id)}
          className="absolute top-1 right-1 p-0.5 rounded opacity-0 group-hover:opacity-100 hover:bg-red-500/10 transition-all"
        >
          <X className="w-3 h-3 text-zinc-600 hover:text-red-400" />
        </button>
      )}

      <div className="flex items-center gap-2 mb-1.5">
        {colorDot}
        <span className="text-xs font-medium text-zinc-300">{element.title}</span>
      </div>

      {/* Color palette preview */}
      {element.type === 'mood' && element.color && (
        <div className="flex gap-1 mb-2">
          {['#7c3aed', '#06b6d4', '#f59e0b', '#ef4444', '#10b981'].map((c) => (
            <div
              key={c}
              className="w-4 h-4 rounded-full cursor-pointer border border-white/10"
              style={{ backgroundColor: c }}
              onClick={() => onEditDescription(element.description || '')}
            />
          ))}
        </div>
      )}

      {/* Description */}
      {editable && element.type === 'note' ? (
        <textarea
          className="w-full bg-transparent text-[10px] text-zinc-400 resize-none outline-none border-b border-transparent focus:border-zinc-700"
          value={element.description || ''}
          onChange={(e) => onEditDescription(e.target.value)}
          placeholder="添加描述..."
          rows={2}
        />
      ) : (
        element.description && (
          <p className="text-[10px] text-zinc-400 leading-relaxed">{element.description}</p>
        )
      )}

      {/* Tags */}
      {element.tags && element.tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-2">
          {element.tags.map((tag) => (
            <span
              key={tag}
              className="flex items-center gap-0.5 text-[8px] px-1.5 py-0.5 rounded-full bg-zinc-800 text-zinc-400"
            >
              {tag}
              {editable && (
                <button onClick={() => onRemoveTag(tag)} className="hover:text-red-400 ml-0.5">
                  <X className="w-2 h-2" />
                </button>
              )}
            </span>
          ))}
        </div>
      )}

      {/* Add tag input */}
      {editable && showTagInput && (
        <div className="mt-1">
          <input
            className="w-full bg-zinc-800 border border-zinc-700 rounded text-[10px] px-2 py-1 text-zinc-300 outline-none"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && tagInput.trim()) {
                onAddTag(tagInput.trim());
                setTagInput('');
                setShowTagInput(false);
              }
              if (e.key === 'Escape') setShowTagInput(false);
            }}
            placeholder="输入标签后回车"
            autoFocus
          />
        </div>
      )}

      {editable && !showTagInput && (
        <button
          onClick={() => setShowTagInput(true)}
          className="mt-1 text-[8px] text-zinc-600 hover:text-zinc-400 transition-colors"
        >
          + 添加标签
        </button>
      )}
    </div>
  );
}

function getDefaultTitle(type: CreativeElement['type']): string {
  switch (type) {
    case 'mood': return '新情绪板';
    case 'reference': return '新参考图';
    case 'character': return '新角色';
    case 'location': return '新场景';
    case 'note': return '新笔记';
  }
}
