
import React, { useRef, useEffect } from 'react';
import { Copy, Check, Download, RefreshCw, Square, PlayCircle, Edit3 } from 'lucide-react';

interface StoryDisplayProps {
  text: string;
  setText: (text: string) => void;
  isGenerating: boolean;
  onReset: () => void;
  onStop?: () => void;
  onContinue?: () => void;
}

const StoryDisplay: React.FC<StoryDisplayProps> = ({ text, setText, isGenerating, onReset, onStop, onContinue }) => {
  const [copied, setCopied] = React.useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (isGenerating && textareaRef.current) {
      const el = textareaRef.current;
      el.scrollTop = el.scrollHeight;
    }
  }, [text, isGenerating]);

  const handleCopy = () => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    if (!text) return;
    const element = document.createElement("a");
    const file = new Blob([text], {type: 'text/plain'});
    element.href = URL.createObjectURL(file);
    element.download = "story.txt";
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const isEmpty = !text.trim() && !isGenerating;

  return (
    <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-sm border border-slate-200 dark:border-zinc-800 overflow-hidden flex flex-col h-[700px] transition-colors relative">
      {/* Toolbar */}
      <div className="px-6 py-4 border-b border-slate-100 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-900/50 flex items-center justify-between shrink-0 z-10">
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${isGenerating ? 'bg-amber-500 animate-pulse' : (text.trim() ? 'bg-green-500' : 'bg-slate-300 dark:bg-zinc-700')}`} />
          <span className="text-sm font-medium text-slate-600 dark:text-zinc-400 uppercase tracking-wider">
            {isGenerating ? 'Пишем...' : (text.trim() ? 'Редактирование' : 'Пусто')}
          </span>
        </div>
        
        <div className="flex items-center gap-2">
          {isGenerating ? (
            onStop && (
              <button
                onClick={onStop}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg text-xs font-bold hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors mr-2"
              >
                <Square size={12} fill="currentColor" />
                Стоп
              </button>
            )
          ) : (
            onContinue && text.trim().length > 0 && (
              <button
                onClick={onContinue}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-600 text-white rounded-lg text-xs font-bold hover:bg-amber-700 transition-colors mr-2 shadow-sm animate-in fade-in slide-in-from-right-2"
              >
                <PlayCircle size={14} />
                Продолжить
              </button>
            )
          )}
          
          <div className="flex items-center bg-slate-100 dark:bg-zinc-800 p-1 rounded-lg">
            <button
              onClick={handleCopy}
              disabled={!text.trim()}
              className="p-1.5 hover:bg-white dark:hover:bg-zinc-700 rounded-md transition-colors text-slate-500 dark:text-zinc-400 hover:text-amber-600 disabled:opacity-30 disabled:cursor-not-allowed"
              title="Копировать"
            >
              {copied ? <Check size={16} /> : <Copy size={16} />}
            </button>
            <button
              onClick={handleDownload}
              disabled={!text.trim()}
              className="p-1.5 hover:bg-white dark:hover:bg-zinc-700 rounded-md transition-colors text-slate-500 dark:text-zinc-400 hover:text-amber-600 disabled:opacity-30 disabled:cursor-not-allowed"
              title="Скачать .txt"
            >
              <Download size={16} />
            </button>
            <button
              onClick={onReset}
              className="p-1.5 hover:bg-white dark:hover:bg-zinc-700 rounded-md transition-colors text-slate-500 dark:text-zinc-400 hover:text-red-600"
              title="Очистить всё"
            >
              <RefreshCw size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Editor Area */}
      <div className="flex-1 relative bg-[url('https://www.transparenttextures.com/patterns/paper.png')] dark:bg-none">
        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={isGenerating}
          className="w-full h-full p-8 font-serif text-lg text-slate-800 dark:text-zinc-100 bg-transparent outline-none resize-none selection:bg-amber-100 dark:selection:bg-amber-900/30 custom-scrollbar leading-relaxed"
          placeholder="Начните писать свою историю здесь или вставьте готовый текст для редактирования и продолжения..."
        />
        
        {isEmpty && (
          <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center text-center p-8">
            <Edit3 size={48} className="text-slate-200 dark:text-zinc-800 mb-4" />
            <p className="text-slate-400 dark:text-zinc-600 max-w-xs font-sans text-sm italic">
              Холст пуст. Настройте параметры слева для генерации или просто начните печатать здесь.
            </p>
          </div>
        )}
      </div>
      
      {/* Status Bar */}
      {isGenerating && (
        <div className="px-6 py-3 bg-amber-50 dark:bg-amber-900/10 border-t border-amber-100 dark:border-amber-900/20 shrink-0">
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-amber-700 dark:text-amber-500 uppercase tracking-tighter">Муза в процессе создания...</span>
            <div className="flex gap-1">
              <div className="w-1 h-1 bg-amber-400 rounded-full animate-bounce [animation-delay:-0.3s]" />
              <div className="w-1 h-1 bg-amber-400 rounded-full animate-bounce [animation-delay:-0.15s]" />
              <div className="w-1 h-1 bg-amber-400 rounded-full animate-bounce" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StoryDisplay;
