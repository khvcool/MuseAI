
import React from 'react';
import { HistoryEntry } from '../types';
import { History, Clock, ChevronRight, Trash2 } from 'lucide-react';

interface HistoryPanelProps {
  history: HistoryEntry[];
  onSelect: (entry: HistoryEntry) => void;
  onRemove: (id: string) => void;
}

const HistoryPanel: React.FC<HistoryPanelProps> = ({ history, onSelect, onRemove }) => {
  if (history.length === 0) return null;

  const formatDate = (ts: number) => {
    return new Intl.DateTimeFormat('ru-RU', {
      hour: '2-digit',
      minute: '2-digit',
      day: 'numeric',
      month: 'short'
    }).format(ts);
  };

  return (
    <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-sm border border-slate-200 dark:border-zinc-800 overflow-hidden transition-colors">
      <div className="px-5 py-4 border-b border-slate-100 dark:border-zinc-800 flex items-center gap-2 bg-slate-50/50 dark:bg-zinc-900/50">
        <History size={18} className="text-slate-400 dark:text-zinc-500" />
        <h3 className="font-bold text-slate-700 dark:text-zinc-300 text-sm uppercase tracking-wider">История генераций</h3>
      </div>
      <div className="divide-y divide-slate-100 dark:divide-zinc-800 max-h-[400px] overflow-y-auto">
        {history.map((entry) => (
          <div
            key={entry.id}
            className="group p-4 hover:bg-slate-50 dark:hover:bg-zinc-800/50 transition-colors cursor-pointer relative"
            onClick={() => onSelect(entry)}
          >
            <div className="flex justify-between items-start mb-1 gap-2">
              <div className="flex flex-wrap gap-1 max-w-[60%]">
                {entry.params.genres.map(g => (
                  <span key={g} className="text-[9px] font-bold text-amber-600 dark:text-amber-500 uppercase tracking-tighter bg-amber-50 dark:bg-amber-900/20 px-1.5 py-0.5 rounded leading-none border border-amber-100 dark:border-amber-900/30">
                    {g}
                  </span>
                ))}
              </div>
              <div className="flex items-center gap-1.5 text-[9px] text-slate-400 dark:text-zinc-500 font-medium whitespace-nowrap">
                <Clock size={10} />
                {formatDate(entry.timestamp)}
              </div>
            </div>
            <h4 className="text-xs font-semibold text-slate-800 dark:text-zinc-200 line-clamp-1 mb-1 pr-6">
              {entry.params.theme || "Без темы (Импровизация)"}
            </h4>
            <p className="text-[10px] text-slate-500 dark:text-zinc-500 line-clamp-2 italic">
              {entry.text.substring(0, 100)}...
            </p>
            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onRemove(entry.id);
                }}
                className="p-1.5 text-slate-300 dark:text-zinc-600 hover:text-red-500 transition-colors"
              >
                <Trash2 size={14} />
              </button>
              <ChevronRight size={14} className="text-slate-300 dark:text-zinc-600" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default HistoryPanel;
