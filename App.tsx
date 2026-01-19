
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { WritingParams, Character, AppTab, Book, Chapter } from './types';
import { VOLUME_OPTIONS } from './constants';
import { generateStoryStream, suggestTitle } from './services/geminiService';
import WriterForm from './components/WriterForm';
import StoryDisplay from './components/StoryDisplay';
import AnnotationGenerator from './components/AnnotationGenerator';
import CoverGenerator from './components/CoverGenerator';
import ChapterList from './components/ChapterList';
import ExportManager from './components/ExportManager';
import { PenLine, Save, Sun, Moon, Image as ImageIcon, BookOpen, Trash2, FolderOpen, Sparkles, Loader2, AlertTriangle, Files } from 'lucide-react';

const App: React.FC = () => {
  // Main book state
  const [book, setBook] = useState<Book>({
    title: "",
    annotation: "",
    chapters: [{ id: crypto.randomUUID(), title: "Глава 1", content: "", order: 0 }]
  });
  const [currentChapterId, setCurrentChapterId] = useState<string>(book.chapters[0].id);

  // Writing parameters
  const [params, setParams] = useState<WritingParams>({
    genres: [],
    volume: VOLUME_OPTIONS[1],
    theme: "",
    details: ""
  });
  const [characters, setCharacters] = useState<Character[]>([]);
  
  // App state
  const [activeTab, setActiveTab] = useState<AppTab>('writer');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSuggestingTitle, setIsSuggestingTitle] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastSaved, setLastSaved] = useState<number | null>(null);
  const [isDark, setIsDark] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('muse_theme') === 'dark' || 
             (!localStorage.getItem('muse_theme') && window.matchMedia('(prefers-color-scheme: dark)').matches);
    }
    return false;
  });

  // Custom Modal state
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    type: 'danger' | 'warning';
  }>({
    isOpen: false,
    title: "",
    message: "",
    onConfirm: () => {},
    type: 'warning'
  });

  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('muse_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('muse_theme', 'light');
    }
  }, [isDark]);

  useEffect(() => {
    const savedDraft = localStorage.getItem('muse_ai_draft_v7');
    if (savedDraft) {
      try {
        const draft = JSON.parse(savedDraft);
        if (draft.book) setBook(draft.book);
        if (draft.params) setParams(draft.params);
        if (draft.characters) setCharacters(draft.characters);
        if (draft.currentChapterId) setCurrentChapterId(draft.currentChapterId);
      } catch (e) {
        console.error("Failed to parse draft", e);
      }
    }
  }, []);

  useEffect(() => {
    const draft = { book, params, characters, currentChapterId, timestamp: Date.now() };
    localStorage.setItem('muse_ai_draft_v7', JSON.stringify(draft));
    setLastSaved(Date.now());
  }, [book, params, characters, currentChapterId]);

  const toggleTheme = () => setIsDark(prev => !prev);

  const currentChapter = book.chapters.find(c => c.id === currentChapterId) || book.chapters[0];

  const updateChapterContent = (text: string) => {
    setBook(prev => ({
      ...prev,
      chapters: prev.chapters.map(c => c.id === currentChapterId ? { ...c, content: text } : c)
    }));
  };

  const handleRenameChapter = (id: string, newTitle: string) => {
    setBook(prev => ({
      ...prev,
      chapters: prev.chapters.map(c => c.id === id ? { ...c, title: newTitle } : c)
    }));
  };

  const handleAddChapter = () => {
    const newChapter: Chapter = {
      id: crypto.randomUUID(),
      title: `Глава ${book.chapters.length + 1}`,
      content: "",
      order: book.chapters.length
    };
    setBook(prev => ({ ...prev, chapters: [...prev.chapters, newChapter] }));
    setCurrentChapterId(newChapter.id);
    setActiveTab('writer');
  };

  const handleRemoveChapter = (id: string) => {
    if (book.chapters.length <= 1) {
      alert("Нельзя удалить единственную главу.");
      return;
    }

    setConfirmModal({
      isOpen: true,
      title: "Удалить главу?",
      message: "Это действие необратимо. Содержимое главы будет полностью стерто.",
      type: 'danger',
      onConfirm: () => {
        setBook(prev => {
          const updatedChapters = prev.chapters.filter(c => c.id !== id);
          const nextId = updatedChapters.length > 0 ? updatedChapters[0].id : id;
          if (currentChapterId === id) {
            setCurrentChapterId(nextId);
          }
          return { ...prev, chapters: updatedChapters };
        });
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  const handleSuggestBookTitle = async () => {
    const allText = book.chapters.map(c => c.content).join("\n\n").trim();
    if (!allText && !params.theme) {
      setError("Напишите что-нибудь или укажите тему, чтобы я мог придумать название.");
      return;
    }

    setIsSuggestingTitle(true);
    try {
      const suggested = await suggestTitle(allText || params.theme, 'book');
      setBook(prev => ({ ...prev, title: suggested }));
    } catch (err) {
      console.error(err);
    } finally {
      setIsSuggestingTitle(false);
    }
  };

  const handleImportBook = (newBook: Book, newGenres: string[]) => {
    setBook(newBook);
    if (newGenres && newGenres.length > 0) {
      setParams(prev => ({ ...prev, genres: newGenres }));
    }
    if (newBook.chapters.length > 0) {
      setCurrentChapterId(newBook.chapters[0].id);
    }
    setActiveTab('writer');
  };

  const runGeneration = useCallback(async (existing: string = "") => {
    if (params.genres.length === 0 || isGenerating) return;

    setError(null);
    setIsGenerating(true);
    setActiveTab('writer');

    const controller = new AbortController();
    abortControllerRef.current = controller;

    const previousChaptersContext = book.chapters
      .filter(c => c.order < currentChapter.order)
      .sort((a, b) => a.order - b.order)
      .map(c => `Глава: ${c.title}\n${c.content}`)
      .join('\n\n');

    let accumulatedText = existing;

    await generateStoryStream(
      params,
      characters,
      (chunk) => {
        accumulatedText += chunk;
        updateChapterContent(accumulatedText);
      },
      async (fullText) => {
        setIsGenerating(false);
        abortControllerRef.current = null;
        
        const ch = book.chapters.find(c => c.id === currentChapterId);
        if (ch && (ch.title === "Глава 1" || ch.title.startsWith("Глава "))) {
          const suggestedChapter = await suggestTitle(fullText, 'chapter');
          handleRenameChapter(currentChapterId, suggestedChapter);
        }
      },
      (err) => {
        if (err.name === 'AbortError') return;
        setIsGenerating(false);
        abortControllerRef.current = null;
        setError("Ошибка генерации. Проверьте соединение.");
      },
      controller.signal,
      existing,
      currentChapter.title,
      previousChaptersContext
    );
  }, [params, characters, isGenerating, book.chapters, currentChapterId, currentChapter.title, currentChapter.order]);

  const handleReset = () => {
    setConfirmModal({
      isOpen: true,
      title: "Очистить всю рукопись?",
      message: "Вы удалите все главы и наработки. Параметры генерации также будут сброшены для чистого начала.",
      type: 'danger',
      onConfirm: () => {
        const firstId = crypto.randomUUID();
        setBook({
          title: "",
          annotation: "",
          chapters: [{ id: firstId, title: "Глава 1", content: "", order: 0 }]
        });
        setCurrentChapterId(firstId);
        setParams({
          genres: [],
          volume: VOLUME_OPTIONS[1],
          theme: "",
          details: ""
        });
        setCharacters([]);
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  return (
    <div className="min-h-screen bg-[#fcfaf7] dark:bg-zinc-950 transition-colors duration-300">
      <header className="bg-white dark:bg-zinc-900 border-b border-slate-200 dark:border-zinc-800 px-6 py-4 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-amber-600 rounded-xl flex items-center justify-center shadow-lg shadow-amber-600/20 shrink-0">
              <PenLine className="text-white" size={24} />
            </div>
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-2 group">
                <input 
                  value={book.title}
                  onChange={(e) => setBook(prev => ({...prev, title: e.target.value}))}
                  className="text-xl font-bold bg-transparent border-none outline-none text-slate-900 dark:text-zinc-100 tracking-tight focus:text-amber-600 transition-colors placeholder:text-slate-300 dark:placeholder:text-zinc-700 w-full"
                  placeholder="Название книги..."
                />
                <button 
                  onClick={handleSuggestBookTitle}
                  disabled={isSuggestingTitle}
                  className="p-1 text-slate-300 hover:text-amber-500 transition-colors shrink-0 disabled:opacity-50"
                  title="Подобрать название на основе глав"
                >
                  {isSuggestingTitle ? <Loader2 size={16} className="animate-spin text-amber-500" /> : <Sparkles size={16} />}
                </button>
              </div>
              <p className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-widest leading-none mt-0.5">MuseAI Literary Studio</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            {lastSaved && (
              <div className="hidden sm:flex items-center gap-1.5 text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">
                <Save size={12} />
                <span>Автосохранение: {new Date(lastSaved).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              </div>
            )}
            <button onClick={toggleTheme} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-500 transition-colors">
              {isDark ? <Sun size={20} /> : <Moon size={20} />}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          <aside className="lg:col-span-4 order-2 lg:order-1 space-y-6">
            <WriterForm 
              params={params} characters={characters}
              setParams={setParams} setCharacters={setCharacters}
              onSubmit={() => runGeneration("")} isGenerating={isGenerating}
            />

            <ChapterList 
              chapters={book.chapters} 
              currentChapterId={currentChapterId}
              onSelect={setCurrentChapterId}
              onAdd={handleAddChapter}
              onRemove={handleRemoveChapter}
              onRename={handleRenameChapter}
            />

            <button
              onClick={handleReset}
              className="w-full flex items-center justify-center gap-2 py-3 text-xs font-bold text-slate-400 dark:text-zinc-600 hover:text-red-500 transition-colors uppercase tracking-widest border border-slate-200 dark:border-zinc-800 rounded-xl hover:bg-red-50 dark:hover:bg-red-950/20"
            >
              <Trash2 size={14} />
              Сбросить всё и начать заново
            </button>
          </aside>

          <section className="lg:col-span-8 order-1 lg:order-2 space-y-6">
            <div className="bg-white dark:bg-zinc-900 p-1.5 rounded-2xl border border-slate-200 dark:border-zinc-800 flex items-center gap-1 shadow-sm overflow-x-auto">
              {[
                { id: 'writer', icon: PenLine, label: 'Редактор' },
                { id: 'annotation', icon: BookOpen, label: 'Аннотация' },
                { id: 'cover', icon: ImageIcon, label: 'Обложка' },
                { id: 'files', icon: Files, label: 'Файлы' }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as AppTab)}
                  className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                    activeTab === tab.id 
                      ? 'bg-amber-600 text-white shadow-md' 
                      : 'text-slate-500 hover:bg-slate-50 dark:hover:bg-zinc-800'
                  }`}
                >
                  <tab.icon size={16} />
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>

            {error && (
              <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl text-red-700 dark:text-red-400 text-sm font-medium animate-shake">
                {error}
              </div>
            )}

            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              {activeTab === 'writer' && (
                <StoryDisplay 
                  text={currentChapter.content} 
                  setText={updateChapterContent}
                  isGenerating={isGenerating} 
                  onReset={() => updateChapterContent("")}
                  onStop={() => abortControllerRef.current?.abort()}
                  onContinue={() => runGeneration(currentChapter.content)}
                />
              )}
              {activeTab === 'annotation' && (
                <AnnotationGenerator 
                  storyText={book.chapters.map(c => c.content).join('\n')} 
                  genres={params.genres} 
                />
              )}
              {activeTab === 'cover' && (
                <CoverGenerator 
                  theme={params.theme || book.title} 
                  genres={params.genres} 
                />
              )}
              {activeTab === 'files' && (
                <ExportManager 
                  book={book} 
                  genres={params.genres}
                  onImport={handleImportBook}
                />
              )}
            </div>
          </section>
        </div>
      </main>

      {/* Custom Confirmation Modal */}
      {confirmModal.isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-zinc-800 max-w-sm w-full p-8 animate-in zoom-in-95 duration-200">
            <div className="flex flex-col items-center text-center">
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-4 ${confirmModal.type === 'danger' ? 'bg-red-50 text-red-600' : 'bg-amber-50 text-amber-600'}`}>
                <AlertTriangle size={32} />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-zinc-100 mb-2">{confirmModal.title}</h3>
              <p className="text-sm text-slate-500 dark:text-zinc-400 mb-8">{confirmModal.message}</p>
              
              <div className="flex gap-3 w-full">
                <button
                  onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
                  className="flex-1 py-3 px-4 bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 rounded-xl text-sm font-bold hover:bg-slate-200 dark:hover:bg-zinc-700 transition-colors"
                >
                  Отмена
                </button>
                <button
                  onClick={confirmModal.onConfirm}
                  className={`flex-1 py-3 px-4 text-white rounded-xl text-sm font-bold shadow-lg transition-all ${confirmModal.type === 'danger' ? 'bg-red-600 hover:bg-red-700 shadow-red-600/20' : 'bg-amber-600 hover:bg-amber-700 shadow-amber-600/20'}`}
                >
                  Подтвердить
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
