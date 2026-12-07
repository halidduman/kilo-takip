import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useEffect, useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import {
  GestureDetector,
  useExclusiveGestures,
  usePanGesture,
  useTapGesture,
} from 'react-native-gesture-handler';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { ReaderTheme } from '../constants/themes';
import { BookPage, ReaderSettings } from '../types/reader';
import { BookPageView } from './BookPageView';

interface PageTurnReaderProps {
  pages: BookPage[];
  currentIndex: number;
  bookmarks: number[];
  theme: ReaderTheme;
  settings: ReaderSettings;
  topInset: number;
  bottomInset: number;
  hudVisible: boolean;
  onChangePage: (nextIndex: number) => void;
  onToggleHud: () => void;
  onHideHud: () => void;
}

const SNAP_SPRING = {
  damping: 26,
  stiffness: 280,
  mass: 0.8,
  overshootClamping: true,
};

const TURN_DURATION = 260;
const TURN_EASING = Easing.bezier(0.22, 1, 0.36, 1);

interface PageSlotProps {
  page: BookPage;
  index: number;
  totalPages: number;
  isCurrent: boolean;
  isBookmarked: boolean;
  theme: ReaderTheme;
  settings: ReaderSettings;
  topInset: number;
  bottomInset: number;
  position: SharedValue<number>;
  widthSV: SharedValue<number>;
  totalPagesSV: SharedValue<number>;
  isCurlSV: SharedValue<boolean>;
}

const PageSlot = React.memo(function PageSlot({
  page,
  index,
  totalPages,
  isCurrent,
  isBookmarked,
  theme,
  settings,
  topInset,
  bottomInset,
  position,
  widthSV,
  totalPagesSV,
  isCurlSV,
}: PageSlotProps) {
  const layerStyle = useAnimatedStyle(() => {
    const pos = position.get();
    const w = widthSV.get();
    const maxIdx = Math.max(0, totalPagesSV.get() - 1);
    const curl = isCurlSV.get();
    const rel = index - pos;

    // İlk sayfa sağa çekilirken sınır esnemesi
    if (pos < 0) {
      if (index === 0) {
        return {
          opacity: 1,
          zIndex: 2,
          transform: [{ translateX: -pos * w }],
        };
      }
      return {
        opacity: 0,
        zIndex: 0,
        transform: [{ translateX: w * 2 }],
      };
    }

    // Son sayfa sola çekilirken sınır esnemesi
    if (pos > maxIdx) {
      if (index === maxIdx) {
        return {
          opacity: 1,
          zIndex: 2,
          transform: [{ translateX: (maxIdx - pos) * w }],
        };
      }
      return {
        opacity: 0,
        zIndex: 0,
        transform: [{ translateX: w * 2 }],
      };
    }

    // Görünüm penceresi dışındaki sayfalar gizlenir
    if (rel <= -1 || rel >= 1) {
      return {
        opacity: 0,
        zIndex: 0,
        transform: [{ translateX: w * 2 }],
      };
    }

    // Üst katman: aktif veya çevrilmekte olan sayfa (rel ∈ (-1, 0])
    if (rel <= 0) {
      if (!curl) {
        return {
          opacity: 1,
          zIndex: 2,
          transform: [{ translateX: rel * w }],
        };
      }

      const progress = -rel; // 0 -> 1
      const rotateY = interpolate(
        progress,
        [0, 1],
        [0, -9],
        Extrapolation.CLAMP
      );
      const scale = interpolate(
        progress,
        [0, 0.6, 1],
        [1, 0.992, 0.985],
        Extrapolation.CLAMP
      );

      return {
        opacity: 1,
        zIndex: 2,
        transform: [
          { perspective: 1400 },
          { translateX: rel * w },
          { rotateY: `${rotateY}deg` },
          { scale },
        ],
      };
    }

    // Alt katman: alttan açılan veya altta gerileyen sayfa (rel ∈ (0, 1))
    if (!curl) {
      return {
        opacity: 1,
        zIndex: 1,
        transform: [{ translateX: rel * w }],
      };
    }

    const parallaxX = rel * w * 0.12;
    const scale = interpolate(rel, [0, 1], [1, 0.972], Extrapolation.CLAMP);

    return {
      opacity: 1,
      zIndex: 1,
      transform: [{ translateX: parallaxX }, { scale }],
    };
  });

  const castShadowStyle = useAnimatedStyle(() => {
    const pos = position.get();
    const maxIdx = Math.max(0, totalPagesSV.get() - 1);
    if (!isCurlSV.get() || pos < 0 || pos > maxIdx) {
      return { opacity: 0 };
    }
    const rel = index - pos;
    if (rel >= 0 || rel <= -1) {
      return { opacity: 0 };
    }
    const progress = -rel;
    return {
      opacity: interpolate(
        progress,
        [0, 0.08, 0.85, 1],
        [0, 1, 0.75, 0],
        Extrapolation.CLAMP
      ),
    };
  });

  const scrimStyle = useAnimatedStyle(() => {
    const pos = position.get();
    const maxIdx = Math.max(0, totalPagesSV.get() - 1);
    if (!isCurlSV.get() || pos < 0 || pos > maxIdx) {
      return { opacity: 0 };
    }
    const rel = index - pos;
    if (rel <= 0 || rel >= 1) {
      return { opacity: 0 };
    }
    return {
      opacity: interpolate(rel, [0, 1], [0, 0.16], Extrapolation.CLAMP),
    };
  });

  return (
    <Animated.View
      pointerEvents={isCurrent ? 'auto' : 'none'}
      style={[styles.pageLayer, layerStyle]}
    >
      <BookPageView
        page={page}
        pageIndex={index}
        totalPages={totalPages}
        theme={theme}
        settings={settings}
        isBookmarked={isBookmarked}
        topInset={topInset}
        bottomInset={bottomInset}
      />
      <Animated.View pointerEvents="none" style={[styles.scrim, scrimStyle]} />
      <Animated.View
        pointerEvents="none"
        style={[styles.trailingShadowWrap, castShadowStyle]}
      >
        <LinearGradient
          colors={['rgba(0,0,0,0.22)', 'rgba(0,0,0,0.06)', 'transparent']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </Animated.View>
  );
});

export function PageTurnReader({
  pages,
  currentIndex,
  bookmarks,
  theme,
  settings,
  topInset,
  bottomInset,
  hudVisible,
  onChangePage,
  onToggleHud,
  onHideHud,
}: PageTurnReaderProps) {
  const { width } = useWindowDimensions();

  const position = useSharedValue(currentIndex);
  const currentIdxSV = useSharedValue(currentIndex);
  const lastUiCommittedIndex = useSharedValue(currentIndex);
  const isAnimating = useSharedValue(false);
  const hudVisibleSV = useSharedValue(hudVisible);
  const widthSV = useSharedValue(width);
  const totalPagesSV = useSharedValue(pages.length);
  const isCurlSV = useSharedValue(settings.transition === 'curl');

  useEffect(() => {
    widthSV.set(width);
  }, [width, widthSV]);

  useEffect(() => {
    totalPagesSV.set(pages.length);
  }, [pages.length, totalPagesSV]);

  useEffect(() => {
    hudVisibleSV.set(hudVisible);
  }, [hudVisible, hudVisibleSV]);

  useEffect(() => {
    isCurlSV.set(settings.transition === 'curl');
  }, [isCurlSV, settings.transition]);

  // Harici sayfa atlamalarında (İçindekiler veya alt gezgin) konumu doğrudan eşitle.
  // Normal kaydırma/dokunma geçişlerinde UI thread konumu zaten hedefe vardığı için sıfırlama yapılmaz.
  useEffect(() => {
    if (currentIndex !== lastUiCommittedIndex.get()) {
      isAnimating.set(false);
      lastUiCommittedIndex.set(currentIndex);
      currentIdxSV.set(currentIndex);
      position.set(currentIndex);
    }
  }, [currentIndex, currentIdxSV, isAnimating, lastUiCommittedIndex, position]);

  const bookmarkSet = useMemo(() => new Set(bookmarks), [bookmarks]);

  const triggerTurnHaptic = useCallback(() => {
    Haptics.selectionAsync().catch(() => {});
  }, []);

  const commitPageChange = useCallback(
    (nextIdx: number) => {
      onChangePage(nextIdx);
    },
    [onChangePage]
  );

  const panGesture = usePanGesture({
    activeOffsetX: [-12, 12],
    failOffsetY: [-16, 16],
    onUpdate: (event) => {
      'worklet';
      if (isAnimating.get()) return;

      const w = Math.max(1, widthSV.get());
      const base = currentIdxSV.get();
      const maxIdx = Math.max(0, totalPagesSV.get() - 1);
      const rawPos = base - event.translationX / w;

      if (rawPos < 0) {
        position.set(rawPos * 0.22);
      } else if (rawPos > maxIdx) {
        position.set(maxIdx + (rawPos - maxIdx) * 0.22);
      } else {
        position.set(Math.max(base - 1, Math.min(base + 1, rawPos)));
      }
    },
    onDeactivate: (event) => {
      'worklet';
      if (isAnimating.get()) return;

      const base = currentIdxSV.get();
      const maxIdx = Math.max(0, totalPagesSV.get() - 1);
      const delta = position.get() - base;
      const vx = event.velocityX;

      const shouldAdvance =
        base < maxIdx && (delta > 0.22 || (vx < -420 && delta > 0.04));
      const shouldRetreat =
        base > 0 && (delta < -0.22 || (vx > 420 && delta < -0.04));

      if (shouldAdvance || shouldRetreat) {
        const target = shouldAdvance ? base + 1 : base - 1;
        isAnimating.set(true);
        currentIdxSV.set(target);
        lastUiCommittedIndex.set(target);

        scheduleOnRN(triggerTurnHaptic);
        if (hudVisibleSV.get()) {
          scheduleOnRN(onHideHud);
        }

        position.set(
          withTiming(
            target,
            { duration: TURN_DURATION, easing: TURN_EASING },
            (finished) => {
              isAnimating.set(false);
              if (finished) {
                scheduleOnRN(commitPageChange, target);
              }
            }
          )
        );
      } else if (position.get() !== base) {
        position.set(withSpring(base, SNAP_SPRING));
      }
    },
    onFinalize: () => {
      'worklet';
      if (isAnimating.get()) return;
      const base = currentIdxSV.get();
      if (position.get() !== base) {
        position.set(withSpring(base, SNAP_SPRING));
      }
    },
  });

  const tapGesture = useTapGesture({
    maxDeltaX: 10,
    maxDeltaY: 10,
    onDeactivate: (event) => {
      'worklet';
      if (event.canceled || isAnimating.get()) return;

      const w = Math.max(1, widthSV.get());
      const base = currentIdxSV.get();
      const maxIdx = Math.max(0, totalPagesSV.get() - 1);
      const tapX = event.x;

      if (tapX <= w * 0.2 && base > 0) {
        const target = base - 1;
        isAnimating.set(true);
        currentIdxSV.set(target);
        lastUiCommittedIndex.set(target);
        scheduleOnRN(triggerTurnHaptic);
        if (hudVisibleSV.get()) {
          scheduleOnRN(onHideHud);
        }
        position.set(
          withTiming(
            target,
            { duration: TURN_DURATION, easing: TURN_EASING },
            (finished) => {
              isAnimating.set(false);
              if (finished) {
                scheduleOnRN(commitPageChange, target);
              }
            }
          )
        );
      } else if (tapX >= w * 0.8 && base < maxIdx) {
        const target = base + 1;
        isAnimating.set(true);
        currentIdxSV.set(target);
        lastUiCommittedIndex.set(target);
        scheduleOnRN(triggerTurnHaptic);
        if (hudVisibleSV.get()) {
          scheduleOnRN(onHideHud);
        }
        position.set(
          withTiming(
            target,
            { duration: TURN_DURATION, easing: TURN_EASING },
            (finished) => {
              isAnimating.set(false);
              if (finished) {
                scheduleOnRN(commitPageChange, target);
              }
            }
          )
        );
      } else {
        scheduleOnRN(onToggleHud);
      }
    },
  });

  const composedGesture = useExclusiveGestures(panGesture, tapGesture);

  const visibleIndices = useMemo(() => {
    const list: number[] = [];
    if (currentIndex > 0) list.push(currentIndex - 1);
    list.push(currentIndex);
    if (currentIndex < pages.length - 1) list.push(currentIndex + 1);
    return list;
  }, [currentIndex, pages.length]);

  return (
    <GestureDetector gesture={composedGesture}>
      <View style={[styles.stage, { backgroundColor: theme.pageUnderlay }]}>
        {visibleIndices.map((idx) => {
          const page = pages[idx];
          if (!page) return null;
          return (
            <PageSlot
              key={page.id}
              page={page}
              index={idx}
              totalPages={pages.length}
              isCurrent={idx === currentIndex}
              isBookmarked={bookmarkSet.has(idx)}
              theme={theme}
              settings={settings}
              topInset={topInset}
              bottomInset={bottomInset}
              position={position}
              widthSV={widthSV}
              totalPagesSV={totalPagesSV}
              isCurlSV={isCurlSV}
            />
          );
        })}
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  stage: {
    flex: 1,
    overflow: 'hidden',
  },
  pageLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  scrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: '#000000',
  },
  trailingShadowWrap: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: -30,
    width: 30,
  },
});
