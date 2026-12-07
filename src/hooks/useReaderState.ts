import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useState } from 'react';
import { ARABIC_FONTS } from '../constants/fonts';
import { READER_THEMES } from '../constants/themes';
import { BOOK_PAGES } from '../data/bookPages';
import {
  ArabicFontId,
  FontStyleId,
  LineSpacingId,
  PageTransitionId,
  ReaderPersistedState,
  ReaderSettings,
  ThemeId,
} from '../types/reader';

const STORAGE_KEY = '@hatme_reader_state_v1';

const DEFAULT_SETTINGS: ReaderSettings = {
  theme: 'white',
  fontSize: 18,
  fontStyle: 'serif',
  arabicFont: 'notoNaskh',
  lineSpacing: 'balanced',
  transition: 'curl',
};

const DEFAULT_STATE: ReaderPersistedState = {
  currentPageIndex: 0,
  bookmarks: [],
  settings: DEFAULT_SETTINGS,
};

function clampPageIndex(index: number): number {
  return Math.max(0, Math.min(BOOK_PAGES.length - 1, Math.round(index)));
}

function sanitizeSettings(raw?: Partial<ReaderSettings>): ReaderSettings {
  const theme: ThemeId =
    raw?.theme && raw.theme in READER_THEMES
      ? raw.theme
      : DEFAULT_SETTINGS.theme;
  const arabicFont: ArabicFontId =
    raw?.arabicFont && raw.arabicFont in ARABIC_FONTS
      ? raw.arabicFont
      : DEFAULT_SETTINGS.arabicFont;
  const fontStyle: FontStyleId =
    raw?.fontStyle === 'serif' || raw?.fontStyle === 'sans'
      ? raw.fontStyle
      : DEFAULT_SETTINGS.fontStyle;
  const lineSpacing: LineSpacingId =
    raw?.lineSpacing === 'compact' ||
    raw?.lineSpacing === 'balanced' ||
    raw?.lineSpacing === 'relaxed'
      ? raw.lineSpacing
      : DEFAULT_SETTINGS.lineSpacing;
  const transition: PageTransitionId =
    raw?.transition === 'curl' || raw?.transition === 'slide'
      ? raw.transition
      : DEFAULT_SETTINGS.transition;
  const fontSize =
    typeof raw?.fontSize === 'number' &&
    raw.fontSize >= 14 &&
    raw.fontSize <= 26
      ? Math.round(raw.fontSize)
      : DEFAULT_SETTINGS.fontSize;

  return {
    theme,
    fontSize,
    fontStyle,
    arabicFont,
    lineSpacing,
    transition,
  };
}

export function useReaderState() {
  const [state, setState] = useState<ReaderPersistedState>(DEFAULT_STATE);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    let active = true;

    async function hydrate() {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (!active) return;

        if (raw) {
          const parsed = JSON.parse(raw) as Partial<ReaderPersistedState>;
          setState({
            currentPageIndex:
              typeof parsed.currentPageIndex === 'number'
                ? clampPageIndex(parsed.currentPageIndex)
                : 0,
            bookmarks: Array.isArray(parsed.bookmarks)
              ? Array.from(
                  new Set(
                    parsed.bookmarks
                      .filter((n): n is number => typeof n === 'number')
                      .map(clampPageIndex)
                  )
                ).sort((a, b) => a - b)
              : [],
            settings: sanitizeSettings(parsed.settings),
          });
        }
      } catch {
        // Storage okuma hatasında varsayılan ayarlarla devam edilir.
      } finally {
        if (active) {
          setIsLoaded(true);
        }
      }
    }

    hydrate();
    return () => {
      active = false;
    };
  }, []);

  // Sayfa çevirme animasyonunu kesmemek için kalıcı kayıt işlemini kısa gecikmeyle arka planda yap.
  useEffect(() => {
    if (!isLoaded) return;
    const timer = setTimeout(() => {
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {
        // Kalıcı kayıt başarısız olsa bile arayüz kesintisiz çalışmaya devam eder.
      });
    }, 120);
    return () => clearTimeout(timer);
  }, [isLoaded, state]);

  const goToPage = useCallback((index: number) => {
    const clamped = clampPageIndex(index);
    setState((prev) => {
      if (prev.currentPageIndex === clamped) return prev;
      return {
        ...prev,
        currentPageIndex: clamped,
      };
    });
  }, []);

  const toggleBookmark = useCallback((index: number) => {
    const clamped = clampPageIndex(index);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setState((prev) => {
      const exists = prev.bookmarks.includes(clamped);
      const bookmarks = exists
        ? prev.bookmarks.filter((item) => item !== clamped)
        : [...prev.bookmarks, clamped].sort((a, b) => a - b);
      return {
        ...prev,
        bookmarks,
      };
    });
  }, []);

  const updateSettings = useCallback((partial: Partial<ReaderSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: sanitizeSettings({
        ...prev.settings,
        ...partial,
      }),
    }));
  }, []);

  return {
    isLoaded,
    currentPageIndex: state.currentPageIndex,
    bookmarks: state.bookmarks,
    settings: state.settings,
    goToPage,
    toggleBookmark,
    updateSettings,
  };
}
