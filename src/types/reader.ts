export type ThemeId = 'white' | 'sage' | 'emerald' | 'black';

export type FontStyleId = 'serif' | 'sans';

export type ArabicFontId =
  | 'notoNaskh'
  | 'scheherazade'
  | 'amiri'
  | 'notoSans';

export type LineSpacingId = 'compact' | 'balanced' | 'relaxed';

export type PageTransitionId = 'curl' | 'slide';

export interface ReaderSettings {
  theme: ThemeId;
  fontSize: number;
  fontStyle: FontStyleId;
  arabicFont: ArabicFontId;
  lineSpacing: LineSpacingId;
  transition: PageTransitionId;
}

export interface ArabicSpan {
  text: string;
  accent?: boolean;
}

export interface BookPage {
  id: string;
  pageNumber: number;
  section: string;
  title: string;
  arabicTitle?: string;
  arabicBismillah?: string;
  arabicBlocks?: ArabicSpan[][];
  arabic?: string;
  paragraphs?: string[];
  note?: string;
  isCover?: boolean;
}

export interface ReaderPersistedState {
  currentPageIndex: number;
  bookmarks: number[]; // zero-based page indices
  settings: ReaderSettings;
}
