import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import {
  initialWindowMetrics,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { ContentsModal } from '../components/ContentsModal';
import { MainMenu } from '../components/MainMenu';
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

  const [inReader, setInReader] = useState(false);
  const [hudVisible, setHudVisible] = useState(false);
  const [contentsOpen, setContentsOpen] = useState(false);
  const [contentsTab, setContentsTab] = useState<'all' | 'bookmarks'>('all');
  const [settingsOpen, setSettingsOpen] = useState(false);

  const readerTransition = useSharedValue(0);

  useEffect(() => {
    readerTransition.set(
      withTiming(inReader ? 1 : 0, {
        duration: 280,
        easing: Easing.bezier(0.22, 1, 0.36, 1),
      })
    );
  }, [inReader, readerTransition]);

  const readerAnimStyle = useAnimatedStyle(() => ({
    opacity: readerTransition.get(),
    transform: [{ scale: 0.985 + readerTransition.get() * 0.015 }],
  }));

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

  const handleStartReading = useCallback(() => {
    setHudVisible(false);
    setInReader(true);
  }, []);

  const handleRestartReading = useCallback(() => {
    goToPage(0);
    setHudVisible(false);
    setInReader(true);
  }, [goToPage]);

  const handleBackToMenu = useCallback(() => {
    setHudVisible(false);
    setInReader(false);
  }, []);

  // Android geri tuşu: açık pencereleri kapatır veya okuyucudan ana menüye döner.
  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if (settingsOpen) {
          setSettingsOpen(false);
          return true;
        }
        if (contentsOpen) {
          setContentsOpen(false);
          return true;
        }
        if (inReader && hudVisible) {
          setHudVisible(false);
          return true;
        }
        if (inReader) {
          setInReader(false);
          return true;
        }
        return false;
      }
    );
    return () => subscription.remove();
  }, [contentsOpen, hudVisible, inReader, settingsOpen]);

  const handleOpenContents = useCallback((tab: 'all' | 'bookmarks') => {
    setContentsTab(tab);
    setContentsOpen(true);
  }, []);

  const handleSelectPageFromContents = useCallback(
    (idx: number) => {
      goToPage(idx);
      setHudVisible(false);
      setInReader(true);
    },
    [goToPage]
  );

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
        hidden={inReader && !effectiveHudVisible}
        style={theme.statusBarStyle}
        animated
      />

      {!inReader ? (
        <MainMenu
          bookTitle={BOOK_META.title}
          bookSubtitle={BOOK_META.subtitle}
          currentPage={currentPage}
          currentIndex={currentPageIndex}
          theme={theme}
          settings={settings}
          topInset={topInset}
          bottomInset={bottomInset}
          onStartReading={handleStartReading}
          onRestartReading={handleRestartReading}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      ) : (
        <Animated.View style={[styles.root, readerAnimStyle]}>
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
            onBackToMenu={handleBackToMenu}
            onOpenContents={() => handleOpenContents('all')}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        </Animated.View>
      )}

      <ContentsModal
        visible={contentsOpen}
        initialTab={contentsTab}
        pages={BOOK_PAGES}
        currentIndex={currentPageIndex}
        bookmarks={bookmarks}
        theme={theme}
        bottomInset={bottomInset}
        onSelectPage={handleSelectPageFromContents}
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
