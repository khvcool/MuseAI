
import React, { useState, useRef, useEffect } from 'react';
import { GENRE_STRUCTURE } from '../constants';
import { ChevronDown, ChevronRight, X, Search, Check } from 'lucide-react';

interface GenreSelectorProps {
  selected: string[];
  onChange: (genres: string[]) => void;
}

const GenreSelector: React.FC<GenreSelectorProps> = ({ selected, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedCats, setExpandedCats] = useState<string[]>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleCategory = (cat: string) => {
    setExpandedCats(prev => 
      prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]
    );
  };

  const toggleGenre = (genre: string) => {
    if (selected.includes(genre)) {
      onChange(selected.filter(g => g !== genre));
    } else if (selected.length < 3) {
      onChange([...selected, genre]);
    }
  };

  const filteredStructure = GENRE_STRUCTURE.map(cat => {
    const matchesCat = cat.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchedSubs = cat.subGenres?.filter(s => s.toLowerCase().includes(searchTerm.toLowerCase())) || [];
    
    if (matchesCat || matchedSubs.length > 0) {
      return { ...cat, subGenres: matchesCat ? cat.subGenres : matchedSubs };
    }
    return null;
  }).filter(Boolean) as typeof GENRE_STRUCTURE;

  return (
    <div className="relative" ref={dropdownRef}>
      <label className="flex items-center justify-between text-sm font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
        <span>Жанры (до 3-х)</span>
        <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-bold uppercase tracking-wider">
          {selected.length} / 3
        </span>
      </label>
      
      <div 
        onClick={() => setIsOpen(!isOpen)}
        className="w-full min-h-[46px] px-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl cursor-pointer hover:border-amber-300 dark:hover:border-amber-900 transition-all flex flex-wrap gap-1.5 items-center"
      >
        {selected.length === 0 ? (
          <span className="text-slate-400 dark:text-zinc-500 text-sm pl-1">Выберите жанры...</span>
        ) : (
          selected.map(g => (
            <span key={g} className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-100 dark:bg-amber-900/30 text-amber-900 dark:text-amber-400 rounded-lg text-xs font-bold border border-amber-200 dark:border-amber-900/40 animate-in zoom-in-95 duration-200">
              {g}
              <X 
                size={12} 
                className="hover:text-red-500 transition-colors" 
                onClick={(e) => { e.stopPropagation(); toggleGenre(g); }} 
              />
            </span>
          ))
        )}
        <ChevronDown size={16} className={`ml-auto text-slate-400 dark:text-zinc-500 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </div>

      {isOpen && (
        <div className="absolute z-[60] mt-2 w-full bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200 transition-colors">
          <div className="p-3 border-b border-slate-100 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-900/50">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500" />
              <input 
                autoFocus
                type="text"
                placeholder="Поиск жанра..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-sm bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none transition-all text-slate-800 dark:text-zinc-100"
              />
            </div>
          </div>
          
          <div className="max-h-[320px] overflow-y-auto p-1 scrollbar-thin">
            {filteredStructure.map(cat => (
              <div key={cat.name} className="mb-1">
                <div 
                  className={`flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer transition-colors ${
                    selected.includes(cat.name) ? 'bg-amber-50 dark:bg-amber-900/20' : 'hover:bg-slate-50 dark:hover:bg-zinc-800/50'
                  }`}
                  onClick={() => cat.subGenres ? toggleCategory(cat.name) : toggleGenre(cat.name)}
                >
                  <div className="flex items-center gap-2">
                    {cat.subGenres && (
                      <span className="text-slate-400 dark:text-zinc-500">
                        {expandedCats.includes(cat.name) || searchTerm ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      </span>
                    )}
                    <span className={`text-sm ${selected.includes(cat.name) ? 'font-bold text-amber-900 dark:text-amber-400' : 'font-medium text-slate-700 dark:text-zinc-300'}`}>
                      {cat.name}
                    </span>
                  </div>
                  {selected.includes(cat.name) && <Check size={14} className="text-amber-600 dark:text-amber-500" />}
                </div>

                {(expandedCats.includes(cat.name) || searchTerm) && cat.subGenres && (
                  <div className="ml-6 mt-1 space-y-0.5 border-l border-slate-100 dark:border-zinc-800">
                    {cat.subGenres.map(sub => (
                      <div 
                        key={sub}
                        onClick={() => toggleGenre(sub)}
                        className={`flex items-center justify-between px-3 py-1.5 rounded-lg cursor-pointer transition-colors ${
                          selected.includes(sub) ? 'bg-amber-50 dark:bg-amber-900/20 text-amber-900 dark:text-amber-400 font-bold' : 'hover:bg-slate-50 dark:hover:bg-zinc-800/50 text-slate-600 dark:text-zinc-400 font-medium'
                        }`}
                      >
                        <span className="text-xs">{sub}</span>
                        {selected.includes(sub) && <Check size={12} className="text-amber-600 dark:text-amber-500" />}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
          
          <div className="p-3 bg-slate-50 dark:bg-zinc-900/80 border-t border-slate-100 dark:border-zinc-800 flex justify-between items-center">
             <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-widest">
               Выбрано: {selected.length} / 3
             </span>
             <button 
               onClick={() => setIsOpen(false)}
               className="text-xs font-bold text-amber-600 dark:text-amber-500 hover:text-amber-700"
             >
               Готово
             </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default GenreSelector;
