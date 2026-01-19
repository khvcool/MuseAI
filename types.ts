
export interface Character {
  id: string;
  name: string;
  description: string;
}

export interface WritingParams {
  genres: string[];
  volume: string;
  theme: string;
  details: string;
}

export interface Chapter {
  id: string;
  title: string;
  content: string;
  order: number;
}

export interface Book {
  title: string;
  annotation: string;
  chapters: Chapter[];
}

export interface HistoryEntry {
  id: string;
  timestamp: number;
  params: WritingParams;
  characters: Character[];
  book: Book;
}

export interface GenreCategory {
  name: string;
  subGenres?: string[];
}

export type AppTab = 'writer' | 'structure' | 'annotation' | 'cover' | 'files';
