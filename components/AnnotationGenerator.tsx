
import React, { useState } from 'react';
import { generateAnnotation } from '../services/geminiService';
import { Sparkles, Copy, Check, Loader2, FileText, RefreshCw } from 'lucide-react';

interface AnnotationGeneratorProps {
  storyText: string;
  genres: string[];
}

const AnnotationGenerator: React.FC<AnnotationGeneratorProps> = ({ storyText, genres }) => {
  const [annotation, setAnnotation] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleGenerate = async () => {
    if (!storyText.trim()) return;
    setIsGenerating(true);
    try {
      const result = await generateAnnotation(storyText, genres);
      setAnnotation(result);
    } catch (error) {
      alert("Не удалось сгенерировать аннотацию.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(annotation);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-sm border border-slate-200 dark:border-zinc-800 h-[700px] flex flex-col transition-colors overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-900/50 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <FileText size={18} className="text-amber-600" />
          <span className="text-sm font-bold text-slate-700 dark:text-zinc-300 uppercase tracking-wider">Аннотация книги</span>
        </div>
        {annotation && (
          <button onClick={handleCopy} className="p-2 hover:bg-white dark:hover:bg-zinc-800 rounded-lg text-slate-500 transition-colors">
            {copied ? <Check size={18} className="text-green-500" /> : <Copy size={18} />}
          </button>
        )}
      </div>

      <div className="flex-1 p-8 flex flex-col gap-6 overflow-y-auto">
        {!annotation && !isGenerating ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center max-w-sm mx-auto">
            <div className="w-16 h-16 bg-amber-50 dark:bg-amber-900/20 rounded-2xl flex items-center justify-center mb-4">
              <Sparkles size={32} className="text-amber-600" />
            </div>
            <h3 className="text-lg font-bold text-slate-800 dark:text-zinc-200 mb-2">Создать блёрб</h3>
            <p className="text-sm text-slate-500 dark:text-zinc-500 mb-6">
              ИИ проанализирует ваш текст и составит профессиональное описание для обложки.
            </p>
            <button
              onClick={handleGenerate}
              disabled={!storyText.trim()}
              className="w-full py-3 bg-amber-600 text-white rounded-xl font-bold hover:bg-amber-700 transition-all disabled:opacity-50 shadow-lg shadow-amber-600/20"
            >
              Сгенерировать
            </button>
          </div>
        ) : (
          <div className="space-y-6 animate-in fade-in duration-500">
            <textarea
              value={annotation}
              onChange={(e) => setAnnotation(e.target.value)}
              className="w-full min-h-[400px] p-6 bg-slate-50 dark:bg-zinc-800/50 border border-slate-200 dark:border-zinc-700 rounded-2xl text-lg text-slate-800 dark:text-zinc-100 outline-none focus:ring-2 focus:ring-amber-500/20 leading-relaxed font-serif italic"
            />
            <button
              onClick={handleGenerate}
              disabled={isGenerating}
              className="flex items-center justify-center gap-2 w-full py-3 border-2 border-amber-600/30 text-amber-600 dark:text-amber-500 rounded-xl font-bold hover:bg-amber-50 dark:hover:bg-amber-900/10 transition-all"
            >
              {isGenerating ? <Loader2 size={18} className="animate-spin" /> : <RefreshCw size={18} />}
              Переписать аннотацию
            </button>
          </div>
        )}
      </div>
      
      {isGenerating && (
        <div className="absolute inset-0 bg-white/50 dark:bg-zinc-950/50 backdrop-blur-sm flex items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <div className="w-12 h-12 border-4 border-amber-600/20 border-t-amber-600 rounded-full animate-spin" />
            <p className="text-sm font-bold text-amber-700 dark:text-amber-500 animate-pulse uppercase tracking-widest">Анализируем сюжет...</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default AnnotationGenerator;
