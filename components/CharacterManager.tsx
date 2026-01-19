
import React, { useState } from 'react';
import { Character, WritingParams } from '../types';
import { UserPlus, X, UserCircle, Sparkles, Loader2 } from 'lucide-react';
import { generateCharacters } from '../services/geminiService';

interface CharacterManagerProps {
  characters: Character[];
  params: WritingParams;
  onAdd: (char: Character) => void;
  onRemove: (id: string) => void;
  onBatchAdd: (chars: Character[]) => void;
}

const CharacterManager: React.FC<CharacterManagerProps> = ({ characters, params, onAdd, onRemove, onBatchAdd }) => {
  const [isAdding, setIsAdding] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');

  const handleAdd = () => {
    if (newName.trim()) {
      onAdd({
        id: crypto.randomUUID(),
        name: newName.trim(),
        description: newDesc.trim()
      });
      setNewName('');
      setNewDesc('');
      setIsAdding(false);
    }
  };

  const handleAiGenerate = async () => {
    if (params.genres.length === 0) {
      alert("Сначала выберите жанры для генерации подходящих персонажей.");
      return;
    }
    
    setIsGenerating(true);
    const suggested = await generateCharacters(params);
    const newChars = suggested.map(s => ({
      id: crypto.randomUUID(),
      name: s.name || "Безымянный",
      description: s.description || ""
    }));
    onBatchAdd(newChars);
    setIsGenerating(false);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-zinc-300">
          <UserCircle size={16} className="text-amber-600" />
          Персонажи
        </label>
        <div className="flex items-center gap-3">
          <button
            onClick={handleAiGenerate}
            disabled={isGenerating || params.genres.length === 0}
            className="text-[10px] font-bold text-amber-600 dark:text-amber-500 hover:text-amber-700 flex items-center gap-1 transition-colors uppercase tracking-wider disabled:opacity-50"
          >
            {isGenerating ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
            ИИ-Герои
          </button>
          {!isAdding && (
            <button
              onClick={() => setIsAdding(true)}
              className="text-xs font-bold text-amber-600 dark:text-amber-500 hover:text-amber-700 flex items-center gap-1 transition-colors"
            >
              <UserPlus size={14} />
              Добавить
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {characters.map((char) => (
          <div
            key={char.id}
            className="group relative flex items-center gap-2 px-3 py-1.5 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-900/40 rounded-full transition-all hover:bg-amber-100 dark:hover:bg-amber-900/30"
          >
            <span className="text-xs font-bold text-amber-900 dark:text-amber-400">{char.name}</span>
            <button
              onClick={() => onRemove(char.id)}
              className="text-amber-400 dark:text-amber-600 hover:text-amber-600 dark:hover:text-amber-400 transition-colors"
            >
              <X size={12} />
            </button>
            {char.description && (
              <div className="absolute hidden group-hover:block z-10 bottom-full left-0 mb-2 w-48 p-2 bg-slate-800 dark:bg-zinc-800 text-white text-[10px] rounded-lg shadow-xl pointer-events-none border dark:border-zinc-700">
                {char.description}
              </div>
            )}
          </div>
        ))}
      </div>

      {isAdding && (
        <div className="p-3 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl space-y-2 animate-in fade-in slide-in-from-top-2 duration-200">
          <input
            autoFocus
            type="text"
            placeholder="Имя персонажа"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="w-full px-3 py-1.5 text-sm bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg focus:ring-2 focus:ring-amber-500/20 outline-none text-slate-800 dark:text-zinc-100"
          />
          <textarea
            placeholder="Описание (черты, роль...)"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            className="w-full px-3 py-1.5 text-sm bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg focus:ring-2 focus:ring-amber-500/20 outline-none resize-none h-16 text-slate-800 dark:text-zinc-100"
          />
          <div className="flex justify-end gap-2">
            <button
              onClick={() => setIsAdding(false)}
              className="px-3 py-1 text-xs font-semibold text-slate-500 dark:text-zinc-400 hover:text-slate-700 dark:hover:text-zinc-200"
            >
              Отмена
            </button>
            <button
              onClick={handleAdd}
              disabled={!newName.trim()}
              className="px-3 py-1 text-xs font-bold bg-amber-600 text-white rounded-lg hover:bg-amber-700 disabled:opacity-50"
            >
              Сохранить
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default CharacterManager;
