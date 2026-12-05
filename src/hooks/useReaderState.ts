import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useState } from 'react';
import { BOOK_PAGES } from '../data/bookPages';
import { ReaderPersistedState, ReaderSettings } from '../types/reader';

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
            settings: {
              ...DEFAULT_SETTINGS,
              ...(parsed.settings ?? {}),
            },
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

  const persist = useCallback((next: ReaderPersistedState) => {
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {
      // Kalıcı kayıt başarısız olsa bile arayüz kesintisiz çalışmaya devam eder.
    });
  }, []);

  const goToPage = useCallback(
    (index: number) => {
      const clamped = clampPageIndex(index);
      setState((prev) => {
        if (prev.currentPageIndex === clamped) return prev;
        const next: ReaderPersistedState = {
          ...prev,
          currentPageIndex: clamped,
        };
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const toggleBookmark = useCallback(
    (index: number) => {
      const clamped = clampPageIndex(index);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      setState((prev) => {
        const exists = prev.bookmarks.includes(clamped);
        const bookmarks = exists
          ? prev.bookmarks.filter((item) => item !== clamped)
          : [...prev.bookmarks, clamped].sort((a, b) => a - b);
        const next: ReaderPersistedState = {
          ...prev,
          bookmarks,
        };
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const updateSettings = useCallback(
    (partial: Partial<ReaderSettings>) => {
      setState((prev) => {
        const next: ReaderPersistedState = {
          ...prev,
          settings: {
            ...prev.settings,
            ...partial,
          },
        };
        persist(next);
        return next;
      });
    },
    [persist]
  );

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
