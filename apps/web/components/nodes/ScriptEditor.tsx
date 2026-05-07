'use client';

import React, { useCallback, useEffect, useState, useRef } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import {
  Bold,
  Italic,
  Heading1,
  Heading2,
  List as ListIcon,
  Quote,
  Undo,
  Redo,
  Sparkles,
} from 'lucide-react';

interface ScriptEditorProps {
  nodeId: string;
  initialContent: Record<string, any> | null;
  onChange: (content: Record<string, any>) => void;
  onAISuggestion: (type: string, context: string) => void;
}

export function ScriptEditor({
  nodeId,
  initialContent,
  onChange,
  onAISuggestion,
}: ScriptEditorProps) {
  const [showSlashMenu, setShowSlashMenu] = useState(false);
  const [slashQuery, setSlashQuery] = useState('');
  const [slashRange, setSlashRange] = useState<any>(null);
  const slashMenuRef = useRef<HTMLDivElement>(null);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3],
        },
      }),
      Placeholder.configure({
        placeholder: '输入 / 触发 AI 助手，或开始编写剧本...',
      }),
    ],
    content: initialContent || {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [],
        },
      ],
    },
    onUpdate: ({ editor: ed }) => {
      const json = ed.getJSON();
      onChange(json);

      // Detect "/" for slash commands
      const { from, to } = ed.state.selection;
      const text = ed.state.doc.textBetween(
        Math.max(0, from - 20),
        from,
        '\n'
      );
      const slashMatch = text.match(/\/(\w*)$/);
      if (slashMatch) {
        setShowSlashMenu(true);
        setSlashQuery(slashMatch[1] || '');
        setSlashRange({ from: from - slashMatch[0].length, to: from });
      } else {
        setShowSlashMenu(false);
        setSlashQuery('');
        setSlashRange(null);
      }
    },
    editorProps: {
      attributes: {
        class:
          'prose prose-invert prose-sm max-w-none focus:outline-none min-h-[200px] p-4 text-zinc-200',
      },
    },
  });

  // Handle slash command selection
  const handleSlashCommand = useCallback(
    (type: string) => {
      if (!editor || !slashRange) return;

      // Delete the slash text
      editor.chain().focus().deleteRange(slashRange).run();
      setShowSlashMenu(false);

      // Trigger AI suggestion
      const context = editor.getText().slice(-200);
      onAISuggestion(type, context);
    },
    [editor, slashRange, onAISuggestion]
  );

  const slashCommands = [
    {
      name: 'generate-scene',
      label: 'AI 生成场景',
      icon: <Sparkles className="w-3.5 h-3.5 text-violet-400" />,
      description: '根据描述自动生成完整场景',
      handler: () => handleSlashCommand('generate-scene'),
    },
    {
      name: 'add-character',
      label: '添加角色对话',
      icon: <UserPlusIcon />,
      description: '插入角色对话模板',
      handler: () => handleSlashCommand('add-character'),
    },
    {
      name: 'insert-shot',
      label: '插入分镜描述',
      icon: <CameraIcon />,
      description: '插入标准分镜格式',
      handler: () => handleSlashCommand('insert-shot'),
    },
    {
      name: 'continue-writing',
      label: 'AI 续写',
      icon: <Sparkles className="w-3.5 h-3.5 text-emerald-400" />,
      description: 'AI 根据上下文继续创作',
      handler: () => handleSlashCommand('continue-writing'),
    },
    {
      name: 'polish',
      label: 'AI 润色',
      icon: <Sparkles className="w-3.5 h-3.5 text-amber-400" />,
      description: '优化当前段落文风和结构',
      handler: () => handleSlashCommand('polish'),
    },
  ];

  if (!editor) return null;

  return (
    <div className="script-editor bg-zinc-900/50 rounded-lg border border-zinc-700/50 relative">
      {/* Toolbar */}
      <div className="flex items-center gap-0.5 px-2 py-1.5 border-b border-zinc-800 flex-wrap">
        <button
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={`p-1.5 rounded hover:bg-zinc-800 transition-colors ${
            editor.isActive('bold') ? 'text-violet-400 bg-zinc-800' : 'text-zinc-400'
          }`}
        >
          <Bold className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={`p-1.5 rounded hover:bg-zinc-800 transition-colors ${
            editor.isActive('italic') ? 'text-violet-400 bg-zinc-800' : 'text-zinc-400'
          }`}
        >
          <Italic className="w-3.5 h-3.5" />
        </button>
        <span className="w-px h-4 bg-zinc-800 mx-1" />
        <button
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          className={`p-1.5 rounded hover:bg-zinc-800 transition-colors ${
            editor.isActive('heading', { level: 1 }) ? 'text-violet-400 bg-zinc-800' : 'text-zinc-400'
          }`}
        >
          <Heading1 className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          className={`p-1.5 rounded hover:bg-zinc-800 transition-colors ${
            editor.isActive('heading', { level: 2 }) ? 'text-violet-400 bg-zinc-800' : 'text-zinc-400'
          }`}
        >
          <Heading2 className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={`p-1.5 rounded hover:bg-zinc-800 transition-colors ${
            editor.isActive('bulletList') ? 'text-violet-400 bg-zinc-800' : 'text-zinc-400'
          }`}
        >
          <ListIcon className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          className={`p-1.5 rounded hover:bg-zinc-800 transition-colors ${
            editor.isActive('blockquote') ? 'text-violet-400 bg-zinc-800' : 'text-zinc-400'
          }`}
        >
          <Quote className="w-3.5 h-3.5" />
        </button>
        <span className="flex-1" />
        <button
          onClick={() => editor.chain().focus().undo().run()}
          className="p-1.5 rounded hover:bg-zinc-800 text-zinc-400"
        >
          <Undo className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => editor.chain().focus().redo().run()}
          className="p-1.5 rounded hover:bg-zinc-800 text-zinc-400"
        >
          <Redo className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Editor Content */}
      <EditorContent editor={editor} />

      {/* Slash Command Menu */}
      {showSlashMenu && (
        <div
          ref={slashMenuRef}
          className="absolute left-4 top-full mt-1 z-50"
        >
          <div className="w-72 bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl overflow-hidden">
            <div className="px-3 py-2 text-[10px] text-zinc-500 uppercase tracking-wider border-b border-zinc-800">
              AI 命令
            </div>
            <div className="py-1 max-h-64 overflow-y-auto">
              {slashCommands
                .filter((cmd) =>
                  cmd.label.toLowerCase().includes(slashQuery.toLowerCase())
                )
                .map((cmd) => (
                  <button
                    key={cmd.name}
                    className="w-full flex items-start gap-3 px-3 py-2.5 text-left hover:bg-violet-500/10 transition-colors"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      cmd.handler();
                    }}
                  >
                    <span className="mt-0.5 flex-shrink-0 w-5 h-5 flex items-center justify-center rounded bg-zinc-800">
                      {cmd.icon}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-zinc-200">
                        {cmd.label}
                      </div>
                      <div className="text-[11px] text-zinc-500 truncate">
                        {cmd.description}
                      </div>
                    </div>
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Bottom status bar */}
      <div className="flex items-center justify-between px-3 py-1.5 border-t border-zinc-800 text-[10px] text-zinc-600">
        <span>TipTap 编辑器</span>
        <span>输入 / 调用 AI</span>
      </div>
    </div>
  );
}

// Simple icon components to avoid imports
function UserPlusIcon() {
  return (
    <svg className="w-3.5 h-3.5 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
    </svg>
  );
}

function CameraIcon() {
  return (
    <svg className="w-3.5 h-3.5 text-pink-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
    </svg>
  );
}
