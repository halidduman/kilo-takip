import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useCallback, useEffect, useState } from 'react';
import {
  LayoutChangeEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  GestureDetector,
  useExclusiveGestures,
  usePanGesture,
  useTapGesture,
} from 'react-native-gesture-handler';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { ReaderTheme } from '../constants/themes';
import { BookPage } from '../types/reader';

interface ReaderHudProps {
  visible: boolean;
  bookTitle: string;
  currentPage: BookPage;
  currentIndex: number;
  totalPages: number;
  bookmarks: number[];
  isBookmarked: boolean;
  theme: ReaderTheme;
  topInset: number;
  bottomInset: number;
  onSelectPage: (index: number) => void;
  onToggleBookmark: () => void;
  onBackToMenu: () => void;
  onOpenContents: () => void;
  onOpenSettings: () => void;
}

const HUD_TIMING = {
  duration: 210,
  easing: Easing.out(Easing.cubic),
};

export function ReaderHud({
  visible,
  bookTitle,
  currentPage,
  currentIndex,
  totalPages,
  bookmarks,
  isBookmarked,
  theme,
  topInset,
  bottomInset,
  onSelectPage,
  onToggleBookmark,
  onBackToMenu,
  onOpenContents,
  onOpenSettings,
}: ReaderHudProps) {
  const [trackWidth, setTrackWidth] = useState(0);
  const hudOpacity = useSharedValue(visible ? 1 : 0);
  const topOffset = useSharedValue(visible ? 0 : -14);
  const bottomOffset = useSharedValue(visible ? 0 : 14);
  const lastScrubbedIndex = useSharedValue(currentIndex);

  useEffect(() => {
    hudOpacity.set(withTiming(visible ? 1 : 0, HUD_TIMING));
    topOffset.set(withTiming(visible ? 0 : -14, HUD_TIMING));
    bottomOffset.set(withTiming(visible ? 0 : 14, HUD_TIMING));
  }, [bottomOffset, hudOpacity, topOffset, visible]);

  useEffect(() => {
    lastScrubbedIndex.set(currentIndex);
  }, [currentIndex, lastScrubbedIndex]);

  const topBarAnimStyle = useAnimatedStyle(() => ({
    opacity: hudOpacity.get(),
    transform: [{ translateY: topOffset.get() }],
  }));

  const bottomBarAnimStyle = useAnimatedStyle(() => ({
    opacity: hudOpacity.get(),
    transform: [{ translateY: bottomOffset.get() }],
  }));

  const handleTrackLayout = useCallback((e: LayoutChangeEvent) => {
    setTrackWidth(e.nativeEvent.layout.width);
  }, []);

  const commitScrub = useCallback(
    (idx: number) => {
      Haptics.selectionAsync().catch(() => {});
      onSelectPage(idx);
    },
    [onSelectPage]
  );

  const indexFromX = useCallback(
    (x: number) => {
      'worklet';
      if (trackWidth <= 0 || totalPages <= 1) return 0;
      const ratio = Math.max(0, Math.min(1, x / trackWidth));
      return Math.round(ratio * (totalPages - 1));
    },
    [totalPages, trackWidth]
  );

  const scrubPan = usePanGesture({
    onUpdate: (event) => {
      'worklet';
      const idx = indexFromX(event.x);
      if (idx !== lastScrubbedIndex.get()) {
        lastScrubbedIndex.set(idx);
        scheduleOnRN(commitScrub, idx);
      }
    },
  });

  const scrubTap = useTapGesture({
    onDeactivate: (event) => {
      'worklet';
      if (event.canceled) return;
      const idx = indexFromX(event.x);
      if (idx !== lastScrubbedIndex.get()) {
        lastScrubbedIndex.set(idx);
        scheduleOnRN(commitScrub, idx);
      }
    },
  });

  const scrubGesture = useExclusiveGestures(scrubPan, scrubTap);

  const ratio = totalPages > 1 ? currentIndex / (totalPages - 1) : 0;
  const thumbLeft = trackWidth > 0 ? ratio * trackWidth : 0;

  return (
    <View
      pointerEvents={visible ? 'box-none' : 'none'}
      style={[StyleSheet.absoluteFill, styles.hudLayer]}
    >
      {/* Üst HUD Çubuğu */}
      <Animated.View
        pointerEvents={visible ? 'auto' : 'none'}
        style={[
          styles.topBar,
          {
            backgroundColor: theme.hudBackground,
            borderBottomColor: theme.border,
            paddingTop: Math.max(topInset, 12) + 4,
          },
          topBarAnimStyle,
        ]}
      >
        <View style={styles.topBarRow}>
          <View style={styles.leftActions}>
            <Pressable
              onPress={onBackToMenu}
              hitSlop={10}
              style={({ pressed }) => [
                styles.menuButton,
                { backgroundColor: theme.accentSoft },
                pressed && { opacity: 0.55 },
              ]}
              accessibilityLabel="Ana menüye dön"
            >
              <Ionicons name="chevron-back" size={16} color={theme.accent} />
              <Text style={[styles.menuButtonText, { color: theme.accent }]}>
                Menü
              </Text>
            </Pressable>

            <Pressable
              onPress={onOpenContents}
              hitSlop={10}
              style={({ pressed }) => [
                styles.iconButton,
                pressed && { opacity: 0.55 },
              ]}
              accessibilityLabel="İçindekiler ve Ayraçlar"
            >
              <Ionicons name="list-outline" size={21} color={theme.text} />
            </Pressable>
          </View>

          <View style={styles.titleCenter}>
            <Text
              numberOfLines={1}
              style={[styles.bookTitle, { color: theme.text }]}
            >
              {bookTitle}
            </Text>
            <Text
              numberOfLines={1}
              style={[styles.sectionSubtitle, { color: theme.textSecondary }]}
            >
              {currentPage.section} · Sayfa {currentPage.pageNumber}
            </Text>
          </View>

          <View style={styles.rightActions}>
            <Pressable
              onPress={onToggleBookmark}
              hitSlop={10}
              style={({ pressed }) => [
                styles.iconButton,
                pressed && { opacity: 0.55 },
              ]}
              accessibilityLabel={isBookmarked ? 'Ayracı kaldır' : 'Ayraç ekle'}
            >
              <Ionicons
                name={isBookmarked ? 'bookmark' : 'bookmark-outline'}
                size={20}
                color={isBookmarked ? theme.accent : theme.text}
              />
            </Pressable>

            <Pressable
              onPress={onOpenSettings}
              hitSlop={10}
              style={({ pressed }) => [
                styles.aaButton,
                { backgroundColor: theme.accentSoft },
                pressed && { opacity: 0.65 },
              ]}
              accessibilityLabel="Okuma ayarları"
            >
              <Text style={[styles.aaText, { color: theme.accent }]}>Aa</Text>
            </Pressable>
          </View>
        </View>
      </Animated.View>

      {/* Alt HUD Çubuğu: Hızlı Sayfa Gezgini */}
      <Animated.View
        pointerEvents={visible ? 'auto' : 'none'}
        style={[
          styles.bottomBar,
          {
            backgroundColor: theme.hudBackground,
            borderTopColor: theme.border,
            paddingBottom: Math.max(bottomInset, 14) + 6,
          },
          bottomBarAnimStyle,
        ]}
      >
        <View style={styles.scrubberHeader}>
          <Pressable
            onPress={() => onSelectPage(Math.max(0, currentIndex - 1))}
            disabled={currentIndex === 0}
            hitSlop={12}
            style={({ pressed }) => [
              styles.stepButton,
              currentIndex === 0 && { opacity: 0.25 },
              pressed && { opacity: 0.55 },
            ]}
          >
            <Ionicons name="chevron-back" size={18} color={theme.text} />
          </Pressable>

          <Text style={[styles.scrubberLabel, { color: theme.textSecondary }]}>
            Sayfa{' '}
            <Text style={{ color: theme.text, fontWeight: '600' }}>
              {currentPage.pageNumber}
            </Text>
            {'  ·  '}
            {currentIndex + 1} / {totalPages}
          </Text>

          <Pressable
            onPress={() =>
              onSelectPage(Math.min(totalPages - 1, currentIndex + 1))
            }
            disabled={currentIndex === totalPages - 1}
            hitSlop={12}
            style={({ pressed }) => [
              styles.stepButton,
              currentIndex === totalPages - 1 && { opacity: 0.25 },
              pressed && { opacity: 0.55 },
            ]}
          >
            <Ionicons name="chevron-forward" size={18} color={theme.text} />
          </Pressable>
        </View>

        <GestureDetector gesture={scrubGesture}>
          <View style={styles.scrubberHitArea} onLayout={handleTrackLayout}>
            <View
              style={[
                styles.scrubberTrack,
                { backgroundColor: theme.border },
              ]}
            >
              <View
                style={[
                  styles.scrubberFill,
                  {
                    backgroundColor: theme.accent,
                    width: `${Math.round(ratio * 100)}%`,
                  },
                ]}
              />
            </View>

            {/* Ayraç eklenmiş sayfaların mini işaretleri */}
            {trackWidth > 0 &&
              bookmarks.map((bmIndex) => {
                const bmRatio =
                  totalPages > 1 ? bmIndex / (totalPages - 1) : 0;
                return (
                  <View
                    key={bmIndex}
                    pointerEvents="none"
                    style={[
                      styles.bookmarkTick,
                      {
                        left: bmRatio * trackWidth - 2,
                        backgroundColor: theme.accent,
                      },
                    ]}
                  />
                );
              })}

            {trackWidth > 0 ? (
              <View
                pointerEvents="none"
                style={[
                  styles.scrubberThumb,
                  {
                    left: thumbLeft - 9,
                    backgroundColor: theme.background,
                    borderColor: theme.accent,
                  },
                ]}
              />
            ) : null}
          </View>
        </GestureDetector>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  hudLayer: {
    zIndex: 50,
    elevation: 16,
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    elevation: 16,
  },
  topBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 38,
  },
  iconButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
  },
  titleCenter: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  bookTitle: {
    fontSize: 14.5,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  sectionSubtitle: {
    fontSize: 11.5,
    marginTop: 1,
    fontVariant: ['tabular-nums'],
  },
  leftActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  menuButton: {
    height: 32,
    paddingLeft: 8,
    paddingRight: 11,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  menuButtonText: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  aaButton: {
    height: 32,
    paddingHorizontal: 11,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aaText: {
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 24,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    elevation: 16,
  },
  scrubberHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  stepButton: {
    width: 32,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrubberLabel: {
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  scrubberHitArea: {
    height: 30,
    justifyContent: 'center',
  },
  scrubberTrack: {
    height: 3,
    borderRadius: 1.5,
    overflow: 'hidden',
  },
  scrubberFill: {
    height: '100%',
    borderRadius: 1.5,
  },
  bookmarkTick: {
    position: 'absolute',
    top: 21,
    width: 4,
    height: 4,
    borderRadius: 2,
    opacity: 0.85,
  },
  scrubberThumb: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
  },
});
