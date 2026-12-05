import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  initialWindowMetrics,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { ContentsModal } from '../components/ContentsModal';
import { PageTurnReader } from '../components/PageTurnReader';
import { ReaderHud } from '../components/ReaderHud';
import { SettingsModal } from '../components/SettingsModal';
import { READER_THEMES } from '../constants/themes';
import { BOOK_META, BOOK_PAGES } from '../data/bookPages';
import { useReaderState } from '../hooks/useReaderState';

export default function ReaderScreen() {
  const insets = useSafeAreaInsets();
  const topInset = Math.max(insets.top, initialWindowMetrics?.insets.top ?? 0);
  const bottomInset = Math.max(
    insets.bottom,
    initialWindowMetrics?.insets.bottom ?? 0
  );

  const {
    isLoaded,
    currentPageIndex,
    bookmarks,
    settings,
    goToPage,
    toggleBookmark,
    updateSettings,
  } = useReaderState();

  // Tam ekran okuma varsayılan; ekrana tek dokunuşla HUD açılır.
  const [hudVisible, setHudVisible] = useState(false);
  const [contentsOpen, setContentsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const theme = READER_THEMES[settings.theme];
  const currentPage = BOOK_PAGES[currentPageIndex] ?? BOOK_PAGES[0];
  const isCurrentBookmarked = bookmarks.includes(currentPageIndex);
  const effectiveHudVisible = hudVisible || contentsOpen || settingsOpen;

  const handleToggleHud = useCallback(() => {
    setHudVisible((prev) => !prev);
  }, []);

  const handleHideHud = useCallback(() => {
    setHudVisible(false);
  }, []);

  const handleToggleCurrentBookmark = useCallback(() => {
    toggleBookmark(currentPageIndex);
  }, [currentPageIndex, toggleBookmark]);

  if (!isLoaded) {
    return (
      <View
        style={[styles.loadingCanvas, { backgroundColor: theme.background }]}
      />
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <StatusBar
        hidden={!effectiveHudVisible}
        style={theme.statusBarStyle}
        animated
      />

      <PageTurnReader
        pages={BOOK_PAGES}
        currentIndex={currentPageIndex}
        bookmarks={bookmarks}
        theme={theme}
        settings={settings}
        topInset={topInset}
        bottomInset={bottomInset}
        hudVisible={effectiveHudVisible}
        onChangePage={goToPage}
        onToggleHud={handleToggleHud}
        onHideHud={handleHideHud}
      />

      <ReaderHud
        visible={effectiveHudVisible}
        bookTitle={BOOK_META.title}
        currentPage={currentPage}
        currentIndex={currentPageIndex}
        totalPages={BOOK_PAGES.length}
        bookmarks={bookmarks}
        isBookmarked={isCurrentBookmarked}
        theme={theme}
        topInset={topInset}
        bottomInset={bottomInset}
        onSelectPage={goToPage}
        onToggleBookmark={handleToggleCurrentBookmark}
        onOpenContents={() => setContentsOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <ContentsModal
        visible={contentsOpen}
        pages={BOOK_PAGES}
        currentIndex={currentPageIndex}
        bookmarks={bookmarks}
        theme={theme}
        bottomInset={bottomInset}
        onSelectPage={goToPage}
        onToggleBookmark={toggleBookmark}
        onClose={() => setContentsOpen(false)}
      />

      <SettingsModal
        visible={settingsOpen}
        settings={settings}
        theme={theme}
        bottomInset={bottomInset}
        onUpdateSettings={updateSettings}
        onClose={() => setSettingsOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  loadingCanvas: {
    flex: 1,
  },
});
