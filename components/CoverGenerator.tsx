
import React, { useState } from 'react';
import { generateCoverImage } from '../services/geminiService';
import { Image as ImageIcon, Sparkles, Download, Loader2, Wand2, AlertCircle } from 'lucide-react';

interface CoverGeneratorProps {
  theme: string;
  genres: string[];
}

const CoverGenerator: React.FC<CoverGeneratorProps> = ({ theme, genres }) => {
  const [prompt, setPrompt] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setIsGenerating(true);
    setError(null);
    try {
      const url = await generateCoverImage(prompt);
      setImageUrl(url);
    } catch (err: any) {
      console.error("Cover UI Error:", err);
      setError(err.message || "Не удалось сгенерировать обложку. Попробуйте изменить описание.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = imageUrl;
    link.download = 'book_cover.png';
    link.click();
  };

  const autoSuggestPrompt = () => {
    const genreText = genres.length > 0 ? genres.join(', ') : 'Contemporary';
    setPrompt(`${genreText} book cover illustration, theme: ${theme || 'epic adventure'}, cinematic atmosphere, professional digital painting, focused composition`);
  };

  return (
    <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-sm border border-slate-200 dark:border-zinc-800 h-[700px] flex flex-col transition-colors overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-900/50 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ImageIcon size={18} className="text-amber-600" />
          <span className="text-sm font-bold text-slate-700 dark:text-zinc-300 uppercase tracking-wider">Генератор обложек</span>
        </div>
        {imageUrl && (
          <button onClick={handleDownload} className="p-2 hover:bg-white dark:hover:bg-zinc-800 rounded-lg text-amber-600 transition-colors" title="Скачать">
            <Download size={18} />
          </button>
        )}
      </div>

      <div className="flex-1 p-8 grid grid-cols-1 md:grid-cols-2 gap-8 overflow-y-auto">
        <div className="space-y-6">
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-widest">Описание обложки</label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Опишите желаемую сцену без упоминания текста..."
              className="w-full h-40 p-4 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl text-sm text-slate-800 dark:text-zinc-100 outline-none focus:ring-2 focus:ring-amber-500/20 resize-none transition-all"
            />
            <button
              onClick={autoSuggestPrompt}
              className="flex items-center gap-1.5 text-[10px] font-bold text-amber-600 hover:text-amber-700 uppercase tracking-wider"
            >
              <Wand2 size={12} />
              Предложить на основе темы
            </button>
          </div>

          <button
            onClick={handleGenerate}
            disabled={isGenerating || !prompt.trim()}
            className="w-full flex items-center justify-center gap-2 py-4 bg-slate-900 dark:bg-amber-600 text-white rounded-xl font-bold hover:opacity-90 transition-all shadow-lg disabled:opacity-50"
          >
            {isGenerating ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
            Сгенерировать арт
          </button>

          {error && (
            <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl flex items-start gap-3 animate-shake">
              <AlertCircle className="text-red-500 shrink-0" size={18} />
              <p className="text-xs text-red-700 dark:text-red-400 font-medium leading-relaxed">{error}</p>
            </div>
          )}
        </div>

        <div className="flex items-center justify-center bg-slate-100 dark:bg-zinc-800/50 rounded-2xl border-2 border-dashed border-slate-200 dark:border-zinc-700 overflow-hidden relative min-h-[400px]">
          {imageUrl ? (
            <img src={imageUrl} alt="Generated Cover" className="w-full h-full object-cover animate-in fade-in zoom-in-95 duration-500" />
          ) : (
            <div className="text-center p-6">
              <ImageIcon size={48} className="mx-auto text-slate-300 dark:text-zinc-700 mb-4" />
              <p className="text-sm text-slate-400 dark:text-zinc-500 font-medium italic">Обложка появится здесь</p>
            </div>
          )}
          
          {isGenerating && (
            <div className="absolute inset-0 bg-white/60 dark:bg-zinc-900/60 backdrop-blur-sm flex items-center justify-center">
               <div className="flex flex-col items-center gap-3">
                 <Loader2 size={32} className="text-amber-600 animate-spin" />
                 <p className="text-xs font-bold text-slate-800 dark:text-zinc-100 uppercase tracking-widest">Визуализация...</p>
               </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CoverGenerator;
