
import React, { useState, useRef } from 'react';
import { Book, Chapter } from '../types';
import { Download, FileCode, FileText, Archive, Loader2, CheckCircle, Upload, FileUp, Info } from 'lucide-react';
import JSZip from 'jszip';

interface ExportManagerProps {
  book: Book;
  genres: string[];
  onImport: (book: Book, genres: string[]) => void;
}

const ExportManager: React.FC<ExportManagerProps> = ({ book, genres, onImport }) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastFormat, setLastFormat] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Helper to generate FB2 XML content
  const generateFB2 = () => {
    const timestamp = new Date().toISOString();
    const cleanBookTitle = (book.title || 'Untitled Book').replace(/[\r\n]+/g, ' ').trim();
    
    let fb2 = `<?xml version="1.0" encoding="UTF-8"?>
<FictionBook xmlns="http://www.gribuser.ru/xml/fictionbook/2.0" xmlns:l="http://www.w3.org/1999/xlink">
  <description>
    <title-info>
      ${genres.map(g => `<genre>${g}</genre>`).join('\n      ')}
      <author><first-name>MuseAI</first-name><last-name>Author</last-name></author>
      <book-title>${cleanBookTitle}</book-title>
      <annotation>${book.annotation ? `<p>${book.annotation.replace(/\n/g, '</p><p>')}</p>` : ''}</annotation>
      <date value="${timestamp.split('T')[0]}">${timestamp.split('T')[0]}</date>
      <lang>ru</lang>
    </title-info>
    <document-info>
      <author><first-name>MuseAI</first-name></author>
      <program-used>MuseAI Literary Suite</program-used>
      <date value="${timestamp}">${timestamp}</date>
      <id>${crypto.randomUUID()}</id>
      <version>1.0</version>
    </document-info>
  </description>
  <body>
    <title><p>${cleanBookTitle}</p></title>`;

    [...book.chapters].sort((a,b) => a.order - b.order).forEach(ch => {
      const cleanChTitle = ch.title.replace(/[\r\n]+/g, ' ').trim();
      fb2 += `
    <section>
      <title><p>${cleanChTitle}</p></title>
      ${ch.content.split('\n').map(p => p.trim() ? `<p>${p}</p>` : '').join('')}
    </section>`;
    });

    fb2 += `
  </body>
</FictionBook>`;
    return fb2;
  };

  // Helper to parse FB2 XML content back into Book structure
  const parseFB2 = (xmlString: string): { book: Book, genres: string[] } => {
    const parser = new DOMParser();
    const xml = parser.parseFromString(xmlString, "application/xml");
    
    const title = xml.querySelector('book-title')?.textContent || xml.querySelector('body > title p')?.textContent || "Импортированная книга";
    const annotation = Array.from(xml.querySelectorAll('annotation p'))
      .map(p => p.textContent)
      .join('\n') || "";

    const genresFound = Array.from(xml.querySelectorAll('genre'))
      .map(g => g.textContent?.trim() || "")
      .filter(g => g.length > 0);

    const chapters: Chapter[] = [];
    const sections = xml.querySelectorAll('body > section');
    
    if (sections.length > 0) {
      sections.forEach((section, index) => {
        const titleEl = section.querySelector('title p') || section.querySelector('title');
        const chTitle = titleEl?.textContent?.replace(/[\r\n]+/g, ' ').trim() || `Глава ${index + 1}`;
        
        const paragraphs = Array.from(section.querySelectorAll('p'))
          .filter(p => p.parentElement === section || p.parentElement?.tagName === 'section' || p.closest('section') === section)
          .map(p => p.textContent)
          .join('\n\n');
        
        chapters.push({
          id: crypto.randomUUID(),
          title: chTitle,
          content: paragraphs,
          order: index
        });
      });
    } else {
      const bodyText = Array.from(xml.querySelectorAll('body p')).map(p => p.textContent).join('\n\n');
      chapters.push({
        id: crypto.randomUUID(),
        title: "Текст книги",
        content: bodyText,
        order: 0
      });
    }

    return { book: { title, annotation, chapters }, genres: genresFound };
  };

  // Helper to parse TXT content back into Book structure
  const parseTXT = (text: string): { book: Book, genres: string[] } => {
    const lines = text.split('\n');
    let title = "Загруженная книга";
    let genresFound: string[] = [];
    let annotation = "";
    let annotationCapture = false;
    let headerEndedIndex = -1;

    // Header parsing
    for (let i = 0; i < Math.min(lines.length, 100); i++) {
      const line = lines[i].trim();
      if (line.startsWith('КНИГА:')) {
        title = line.replace('КНИГА:', '').trim();
      } else if (line.startsWith('ЖАНРЫ:')) {
        genresFound = line.replace('ЖАНРЫ:', '').split(',').map(g => g.trim()).filter(g => g.length > 0);
      } else if (line.startsWith('АННОТАЦИЯ:')) {
        annotationCapture = true;
      } else if (line.startsWith('--- СОДЕРЖАНИЕ ---')) {
        annotationCapture = false;
        headerEndedIndex = i;
        break;
      } else if (annotationCapture) {
        annotation += (annotation ? '\n' : '') + line;
      }
    }

    const contentLines = headerEndedIndex !== -1 ? lines.slice(headerEndedIndex + 1) : lines;
    
    const chapterMarkers = [
      /^===\s*(.*?)\s*===$/,        // === Заголовок ===
      /^(Глава|Chapter|Эпизод|Часть)\s+\d+(.*)$/i, // Глава 1: Заголовок
    ];
    
    let currentTitle = "Начало";
    let currentContent: string[] = [];
    const chapters: Chapter[] = [];

    const flushChapter = () => {
      const content = currentContent.join('\n').trim();
      if (content.length > 0 || (chapters.length === 0 && currentTitle !== "Начало") || chapters.length > 0) {
        const finalTitle = currentTitle.replace(/^===\s*|\s*===$/g, '').replace(/[\r\n]+/g, ' ').trim();
        chapters.push({
          id: crypto.randomUUID(),
          title: finalTitle || `Глава ${chapters.length + 1}`,
          content: content,
          order: chapters.length
        });
      }
    };

    contentLines.forEach(line => {
      let matchedTitle: string | null = null;
      const trimmedLine = line.trim();
      
      for (const regex of chapterMarkers) {
        const match = trimmedLine.match(regex);
        if (match) {
          matchedTitle = match[1] !== undefined ? match[1].trim() : trimmedLine;
          if (!matchedTitle && trimmedLine.startsWith('===')) matchedTitle = `Глава ${chapters.length + 1}`;
          break;
        }
      }

      if (matchedTitle) {
        flushChapter();
        currentTitle = matchedTitle;
        currentContent = [];
      } else {
        currentContent.push(line);
      }
    });

    flushChapter();

    return { book: { title, annotation, chapters }, genres: genresFound };
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    try {
      const name = file.name.toLowerCase();
      if (name.endsWith('.txt')) {
        const text = await file.text();
        const imported = parseTXT(text);
        onImport(imported.book, imported.genres);
      } else if (name.endsWith('.fb2')) {
        const text = await file.text();
        const imported = parseFB2(text);
        onImport(imported.book, imported.genres);
      } else if (name.endsWith('.zip')) {
        const zip = await JSZip.loadAsync(file);
        const fb2File = Object.values(zip.files).find((f: any) => f.name.toLowerCase().endsWith('.fb2'));
        if (fb2File) {
          const content = await (fb2File as any).async('string');
          const imported = parseFB2(content);
          onImport(imported.book, imported.genres);
        } else {
          alert("FB2 файл не найден в архиве.");
        }
      } else {
        alert("Формат не поддерживается. Используйте .txt, .fb2 или .zip (.fb2)");
      }
    } catch (err) {
      console.error(err);
      alert("Ошибка при чтении файла.");
    } finally {
      setIsProcessing(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleDownloadTxt = () => {
    setIsProcessing(true);
    const cleanBookTitle = (book.title || 'БЕЗ НАЗВАНИЯ').replace(/[\r\n]+/g, ' ').trim();
    let content = `КНИГА: ${cleanBookTitle}\n`;
    content += `ЖАНРЫ: ${genres.join(', ')}\n\n`;
    content += `АННОТАЦИЯ:\n${book.annotation}\n\n`;
    content += `--- СОДЕРЖАНИЕ ---\n\n`;
    
    [...book.chapters].sort((a,b) => a.order - b.order).forEach(ch => {
      content += `=== ${ch.title} ===\n\n${ch.content}\n\n`;
    });

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${cleanBookTitle}.txt`;
    link.click();
    setIsProcessing(false);
    setLastFormat('TXT');
    setTimeout(() => setLastFormat(''), 3000);
  };

  const handleDownloadFb2 = (zip: boolean = false) => {
    setIsProcessing(true);
    const fb2Content = generateFB2();
    const cleanBookTitle = (book.title || 'book').replace(/[\r\n]+/g, ' ').trim();

    if (zip) {
      const jszip = new JSZip();
      jszip.file(`${cleanBookTitle}.fb2`, fb2Content);
      jszip.generateAsync({ type: 'blob' }).then(content => {
        const url = URL.createObjectURL(content);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${cleanBookTitle}.fb2.zip`;
        link.click();
        setIsProcessing(false);
        setLastFormat('ZIP');
        setTimeout(() => setLastFormat(''), 3000);
      }).catch(err => {
        console.error(err);
        setIsProcessing(false);
      });
    } else {
      const blob = new Blob([fb2Content], { type: 'application/xml' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${cleanBookTitle}.fb2`;
      link.click();
      setIsProcessing(false);
      setLastFormat('FB2');
      setTimeout(() => setLastFormat(''), 3000);
    }
  };

  return (
    <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-sm border border-slate-200 dark:border-zinc-800 h-[700px] flex flex-col transition-colors overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-900/50 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Archive size={18} className="text-amber-600" />
          <span className="text-sm font-bold text-slate-700 dark:text-zinc-300 uppercase tracking-wider">Управление файлами</span>
        </div>
      </div>

      <div className="flex-1 p-8 grid grid-cols-1 md:grid-cols-2 gap-8 overflow-y-auto">
        <div className="space-y-6">
          <div className="bg-slate-50 dark:bg-zinc-800/50 p-6 rounded-2xl border border-slate-200 dark:border-zinc-700">
            <h3 className="text-sm font-bold text-slate-800 dark:text-zinc-200 mb-4 flex items-center gap-2">
              <Download size={16} className="text-amber-600" /> Экспорт книги
            </h3>
            <div className="space-y-3">
              <button
                onClick={handleDownloadTxt}
                className="w-full flex items-center justify-between p-4 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl hover:border-amber-500 transition-all group"
              >
                <div className="flex items-center gap-3">
                  <FileText className="text-slate-400 group-hover:text-amber-600" />
                  <div className="text-left">
                    <p className="text-sm font-bold text-slate-700 dark:text-zinc-200">Текстовый файл (.txt)</p>
                    <p className="text-[10px] text-slate-400">Простая разметка, читается везде</p>
                  </div>
                </div>
                {lastFormat === 'TXT' ? <CheckCircle size={16} className="text-green-500" /> : <Download size={16} className="text-slate-300" />}
              </button>

              <button
                onClick={() => handleDownloadFb2(false)}
                className="w-full flex items-center justify-between p-4 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl hover:border-amber-500 transition-all group"
              >
                <div className="flex items-center gap-3">
                  <FileCode className="text-slate-400 group-hover:text-amber-600" />
                  <div className="text-left">
                    <p className="text-sm font-bold text-slate-700 dark:text-zinc-200">FictionBook (.fb2)</p>
                    <p className="text-[10px] text-slate-400">Стандарт электронных книг</p>
                  </div>
                </div>
                {lastFormat === 'FB2' ? <CheckCircle size={16} className="text-green-500" /> : <Download size={16} className="text-slate-300" />}
              </button>

              <button
                onClick={() => handleDownloadFb2(true)}
                className="w-full flex items-center justify-between p-4 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl hover:border-amber-500 transition-all group"
              >
                <div className="flex items-center gap-3">
                  <Archive className="text-slate-400 group-hover:text-amber-600" />
                  <div className="text-left">
                    <p className="text-sm font-bold text-slate-700 dark:text-zinc-200">Архив FB2 (.zip)</p>
                    <p className="text-[10px] text-slate-400">Сжатый формат для хранения</p>
                  </div>
                </div>
                {lastFormat === 'ZIP' ? <CheckCircle size={16} className="text-green-500" /> : <Download size={16} className="text-slate-300" />}
              </button>
            </div>
          </div>

          <div className="bg-amber-50 dark:bg-amber-900/10 p-4 rounded-xl border border-amber-100 dark:border-amber-900/20 flex gap-3">
             <Info size={16} className="text-amber-600 shrink-0 mt-0.5" />
             <p className="text-[10px] text-amber-800 dark:text-amber-500 leading-relaxed">
               При экспорте в FB2 сохраняется структура глав, жанры и аннотация. ZIP-архив идеален для пересылки.
             </p>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-slate-50 dark:bg-zinc-800/50 p-6 rounded-2xl border border-slate-200 dark:border-zinc-700">
            <h3 className="text-sm font-bold text-slate-800 dark:text-zinc-200 mb-4 flex items-center gap-2">
              <Upload size={16} className="text-amber-600" /> Импорт рукописи
            </h3>
            
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileUpload} 
              className="hidden" 
              accept=".txt,.fb2,.zip"
            />
            
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isProcessing}
              className="w-full aspect-square flex flex-col items-center justify-center gap-4 bg-white dark:bg-zinc-900 border-2 border-dashed border-slate-200 dark:border-zinc-700 rounded-2xl hover:border-amber-500 transition-all group relative overflow-hidden"
            >
              {isProcessing ? (
                <Loader2 size={32} className="text-amber-600 animate-spin" />
              ) : (
                <>
                  <div className="w-16 h-16 bg-slate-50 dark:bg-zinc-800 rounded-full flex items-center justify-center group-hover:bg-amber-50 dark:group-hover:bg-amber-900/20 transition-colors">
                    <FileUp size={32} className="text-slate-400 group-hover:text-amber-600" />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-bold text-slate-700 dark:text-zinc-200">Загрузить файл</p>
                    <p className="text-[10px] text-slate-400">.txt, .fb2 или .zip</p>
                  </div>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExportManager;
