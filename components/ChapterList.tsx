
import React from 'react';
import { Chapter } from '../types';
import { Plus, GripVertical, Trash2, BookText, FileText } from 'lucide-react';

interface ChapterListProps {
  chapters: Chapter[];
  currentChapterId: string;
  onSelect: (id: string) => void;
  onAdd: () => void;
  onRemove: (id: string) => void;
  onRename: (id: string, newTitle: string) => void;
}

const ChapterList: React.FC<ChapterListProps> = ({ 
  chapters, 
  currentChapterId, 
  onSelect, 
  onAdd, 
  onRemove,
  onRename
}) => {
  // Копируем и сортируем массив, чтобы не мутировать пропсы
  const sortedChapters = [...chapters].sort((a, b) => a.order - b.order);

  return (
    <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-sm border border-slate-200 dark:border-zinc-800 overflow-hidden flex flex-col transition-colors">
      <div className="px-5 py-4 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between bg-slate-50/50 dark:bg-zinc-900/50">
        <div className="flex items-center gap-2">
          <BookText size={18} className="text-amber-600" />
          <h3 className="font-bold text-slate-700 dark:text-zinc-300 text-sm uppercase tracking-wider">Структура книги</h3>
        </div>
        <button 
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onAdd();
          }}
          className="p-1.5 bg-amber-600 text-white rounded-lg hover:bg-amber-700 transition-colors shadow-sm active:scale-95"
          title="Добавить главу"
        >
          <Plus size={16} />
        </button>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-zinc-800 max-h-[400px] overflow-y-auto custom-scrollbar">
        {sortedChapters.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-xs text-slate-400 dark:text-zinc-600 italic">Глав пока нет</p>
          </div>
        ) : (
          sortedChapters.map((chapter, index) => (
            <div
              key={chapter.id}
              className={`group flex items-center gap-3 p-3 transition-colors cursor-pointer relative ${
                currentChapterId === chapter.id 
                  ? 'bg-amber-50 dark:bg-amber-900/10 border-l-4 border-amber-600' 
                  : 'hover:bg-slate-50 dark:hover:bg-zinc-800/50 border-l-4 border-transparent'
              }`}
              onClick={() => onSelect(chapter.id)}
            >
              <div className="text-slate-300 dark:text-zinc-700 cursor-grab active:cursor-grabbing shrink-0">
                <GripVertical size={14} />
              </div>
              
              <div className="flex-1 min-w-0">
                <input
                  value={chapter.title}
                  onChange={(e) => onRename(chapter.id, e.target.value)}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full bg-transparent border-none outline-none text-xs font-bold text-slate-800 dark:text-zinc-200 focus:text-amber-600 dark:focus:text-amber-500 transition-colors"
                  placeholder={`Глава ${index + 1}`}
                />
                <div className="flex items-center gap-2 mt-0.5">
                  <FileText size={10} className="text-slate-400" />
                  <span className="text-[10px] text-slate-400 dark:text-zinc-500">
                    {chapter.content.length} симв.
                  </span>
                </div>
              </div>

              <div className="flex items-center">
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation(); // Критично: останавливаем выбор главы
                    onRemove(chapter.id);
                  }}
                  className="p-2 text-slate-300 dark:text-zinc-600 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg transition-all sm:opacity-0 sm:group-hover:opacity-100 shrink-0 focus:opacity-100 relative z-10"
                  title="Удалить главу"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ChapterList;
