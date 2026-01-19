
import { GoogleGenAI, GenerateContentResponse, Type } from "@google/genai";
import { WritingParams, Character, Book, Chapter } from "../types";
import { SYSTEM_INSTRUCTION } from "../constants";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateCharacters = async (params: WritingParams): Promise<Partial<Character>[]> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Сгенерируй 2-3 интересных персонажа для истории в жанрах: ${params.genres.join(', ')}. 
      Тема: ${params.theme || 'Произвольная'}. 
      Верни ответ в формате JSON: массив объектов с полями name and description.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              description: { type: Type.STRING }
            },
            required: ["name", "description"]
          }
        }
      }
    });

    const json = JSON.parse(response.text || "[]");
    return json;
  } catch (error) {
    console.error("Character Generation Error:", error);
    return [];
  }
};

export const generateAnnotation = async (text: string, genres: string[]): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Напиши захватывающую и профессиональную аннотацию (книжный блёрб) для произведения в жанрах ${genres.join(', ')} на основе следующего текста:
      
      ${text.substring(0, 5000)}
      
      Аннотация должна интриговать читателя, выделять основной конфликт и атмосферу.`,
    });
    return response.text || "";
  } catch (error) {
    console.error("Annotation Generation Error:", error);
    throw error;
  }
};

export const generateCoverImage = async (prompt: string): Promise<string> => {
  try {
    const finalPrompt = `Fantasy/Sci-Fi high-quality book cover art, cinematic lighting, professional digital painting style. NO TEXT, NO FONTS, NO LETTERS. Subject: ${prompt}`;
    
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [{ text: finalPrompt }],
      },
      config: {
        imageConfig: {
          aspectRatio: "3:4"
        }
      }
    });

    if (!response.candidates || response.candidates.length === 0) {
      throw new Error("Модель не вернула вариантов генерации.");
    }

    const candidate = response.candidates[0];
    let imageData: string | null = null;
    let refusalText: string | null = null;
    
    for (const part of candidate.content.parts || []) {
      if (part.inlineData) {
        imageData = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
        break;
      } else if (part.text) {
        refusalText = part.text;
      }
    }

    if (imageData) {
      return imageData;
    }
    
    if (candidate.finishReason === 'SAFETY') {
      throw new Error("Генерация заблокирована фильтрами безопасности. Попробуйте изменить описание.");
    }

    if (refusalText) {
      throw new Error(`Изображение не получено. Ответ модели: ${refusalText}`);
    }

    throw new Error("Изображение не было сгенерировано. Попробуйте уточнить описание.");
  } catch (error: any) {
    console.error("Cover Generation Detailed Error:", error);
    throw error;
  }
};

export const suggestTitle = async (content: string, type: 'book' | 'chapter'): Promise<string> => {
  try {
    const prompt = type === 'book' 
      ? `Проанализируй всё содержание книги ниже и придумай ОДНО идеальное, коммерчески привлекательное и глубокое название. Оно должно отражать суть всей истории.
         ТЕКСТ КНИГИ:
         ${content.substring(0, 10000)}
         Верни ТОЛЬКО название книги, без комментариев.`
      : `Придумай ОДНО короткое и яркое название для главы на основе этого текста:
         ${content.substring(0, 5000)}
         Верни только название.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });
    return response.text?.trim().replace(/[*"']/g, '') || (type === 'book' ? "Безымянный шедевр" : "Новая глава");
  } catch (error) {
    return type === 'book' ? "Безымянная книга" : "Новая глава";
  }
};

export const generateStoryStream = async (
  params: WritingParams,
  characters: Character[],
  onChunk: (text: string) => void,
  onComplete: (fullText: string) => void,
  onError: (error: any) => void,
  signal: AbortSignal,
  existingText: string = "",
  chapterTitle: string = "",
  bookContext: string = ""
) => {
  try {
    // Формируем блок персонажей с явным указанием на "статичные параметры"
    const charactersPrompt = characters.length > 0 
      ? `\n--- СПИСОК ПЕРСОНАЖЕЙ (СТРОГО СОБЛЮДАТЬ ХАРАКТЕРИСТИКИ) ---\n${characters.map(c => `ИМЯ: ${c.name}\nОПИСАНИЕ И ПАРАМЕТРЫ: ${c.description}`).join('\n\n')}\n--------------------------------------------\n`
      : "";

    const genresString = params.genres.join(", ");
    const isContinuation = existingText.trim().length > 0;
    
    const sessionEntropy = `[ID: ${Math.random().toString(36).substring(2, 7)}]`;
    
    const varietyInstruction = `
      ЗАПРЕТ: Не игнорируй уровни и навыки персонажей. Если герой слаб, он не должен внезапно проявлять божественную мощь. 
      Стиль: Живая, динамичная проза.
      ${sessionEntropy}
    `;

    let prompt = "";
    
    if (isContinuation) {
      prompt = `
        ПРОДОЛЖЕНИЕ СЦЕНЫ (ГЛАВА: ${chapterTitle || 'Текущая'}).
        ЖАНРЫ: ${genresString}
        
        ${charactersPrompt}
        
        ЧТО ПРОИСХОДИЛО РАНЕЕ (ДЛЯ КОНТЕКСТА):
        ${bookContext.substring(Math.max(0, bookContext.length - 2000))}

        ТЕКУЩИЙ ТЕКСТ ГЛАВЫ (ПРОДОЛЖАЙ БЕЗ ПОВТОРОВ):
        ${existingText}
        
        ИНСТРУКЦИЯ: Опиши следующие события, учитывая текущее состояние героев и их параметры. 
        ${varietyInstruction}
      `;
    } else {
      const contextSection = bookContext.trim() 
        ? `\nЭТО НОВАЯ ГЛАВА. ПРЕДЫДУЩИЕ СОБЫТИЯ КНИГИ:\n${bookContext.substring(Math.max(0, bookContext.length - 3000))}\n`
        : "\nЗАДАНИЕ: Начни новую историю с нуля.";

      const themeText = params.theme.trim() 
        ? `СЮЖЕТ ГЛАВЫ: ${params.theme}` 
        : "СЮЖЕТ: На твое усмотрение в рамках жанра.";
      
      const detailsText = params.details.trim() 
        ? `ДЕТАЛИ И АКЦЕНТЫ: ${params.details}` 
        : "";

      prompt = `
        ${contextSection}
        НАЗВАНИЕ ГЛАВЫ: ${chapterTitle || 'Новая глава'}
        ЖАНРЫ: ${genresString}
        ОБЪЕМ: ${params.volume}
        
        ${charactersPrompt}
        
        ${themeText}
        ${detailsText}
        ${varietyInstruction}
      `;
    }

    const result = await ai.models.generateContentStream({
      model: 'gemini-3-pro-preview',
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.85, // Снижаем вариативность для контроля параметров
        topP: 0.95,
        topK: 40,
        seed: Math.floor(Math.random() * 1000000)
      },
    });

    let fullText = isContinuation ? existingText : "";
    
    if (isContinuation && !fullText.endsWith('\n')) {
      fullText += '\n\n';
      onChunk('\n\n');
    }

    for await (const chunk of result) {
      if (signal.aborted) {
        onComplete(fullText);
        return;
      }
      const text = (chunk as GenerateContentResponse).text;
      if (text) {
        fullText += text;
        onChunk(text);
      }
    }
    
    onComplete(fullText);
  } catch (error) {
    if (signal.aborted) return;
    onError(error);
  }
};
