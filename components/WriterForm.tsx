
import React from 'react';
import { WritingParams, Character } from '../types';
import { VOLUME_OPTIONS } from '../constants';
import { ScrollText, Feather, Layers, Send } from 'lucide-react';
import CharacterManager from './CharacterManager';
import GenreSelector from './GenreSelector';

interface WriterFormProps {
  params: WritingParams;
  characters: Character[];
  setParams: (params: WritingParams) => void;
  setCharacters: (chars: Character[]) => void;
  onSubmit: () => void;
  isGenerating: boolean;
}

const WriterForm: React.FC<WriterFormProps> = ({ 
  params, 
  characters, 
  setParams, 
  setCharacters, 
  onSubmit, 
  isGenerating 
}) => {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setParams({ ...params, [name]: value });
  };

  const handleGenresChange = (newGenres: string[]) => {
    setParams({ ...params, genres: newGenres });
  };

  const handleAddChar = (char: Character) => setCharacters([...characters, char]);
  const handleRemoveChar = (id: string) => setCharacters(characters.filter(c => c.id !== id));
  const handleBatchAddChars = (newChars: Character[]) => setCharacters([...characters, ...newChars]);

  return (
    <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-sm border border-slate-200 dark:border-zinc-800 p-6 space-y-6 transition-colors">
      <div className="space-y-4">
        
        <GenreSelector 
          selected={params.genres} 
          onChange={handleGenresChange} 
        />

        <div>
          <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
            <Layers size={16} className="text-amber-600" />
            Желаемый объем
          </label>
          <select
            name="volume"
            value={params.volume}
            onChange={handleChange}
            className="w-full px-4 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none transition-all text-slate-800 dark:text-zinc-100"
          >
            {VOLUME_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>
        </div>

        <CharacterManager 
          characters={characters} 
          params={params}
          onAdd={handleAddChar} 
          onRemove={handleRemoveChar} 
          onBatchAdd={handleBatchAddChars}
        />

        <div>
          <label className="flex items-center justify-between text-sm font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
            <span className="flex items-center gap-2">
              <Feather size={16} className="text-amber-600" />
              Тема главы / Сюжет
            </span>
            <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-medium uppercase italic">Опционально</span>
          </label>
          <textarea
            name="theme"
            value={params.theme}
            onChange={handleChange}
            placeholder="О чем эта глава? Можно оставить пустым для импровизации ИИ..."
            className="w-full px-4 py-3 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none transition-all text-slate-800 dark:text-zinc-100 min-h-[100px] resize-none"
          />
        </div>

        <div>
          <label className="flex items-center justify-between text-sm font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
            <span className="flex items-center gap-2">
              <ScrollText size={16} className="text-amber-600" />
              Уточнения (Доп. детали)
            </span>
            <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-medium uppercase italic">Опционально</span>
          </label>
          <textarea
            name="details"
            value={params.details}
            onChange={handleChange}
            placeholder="Например: Темная ночь, звуки грома на фоне..."
            className="w-full px-4 py-3 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none transition-all text-slate-800 dark:text-zinc-100 min-h-[80px] resize-none"
          />
        </div>
      </div>

      <button
        onClick={onSubmit}
        disabled={isGenerating || params.genres.length === 0}
        className={`w-full flex items-center justify-center gap-2 py-4 rounded-xl font-bold transition-all ${
          isGenerating || params.genres.length === 0
            ? 'bg-slate-100 dark:bg-zinc-800 text-slate-400 dark:text-zinc-600 cursor-not-allowed'
            : 'bg-amber-600 text-white hover:bg-amber-700 shadow-md hover:shadow-lg active:scale-[0.98]'
        }`}
      >
        {isGenerating ? (
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            <span>Пишем историю...</span>
          </div>
        ) : (
          <>
            <Send size={18} />
            <span>Начать генерацию</span>
          </>
        )}
      </button>
      
      {!isGenerating && params.genres.length === 0 && (
        <p className="text-[10px] text-center text-red-400 font-bold uppercase tracking-wider">
          Выберите хотя бы один жанр
        </p>
      )}
    </div>
  );
};

export default WriterForm;
