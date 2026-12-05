import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useLayoutEffect, useMemo } from 'react';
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
  stiffness: 260,
  mass: 0.85,
  overshootClamping: true,
};

const TURN_DURATION = 310;
const TURN_EASING = Easing.bezier(0.22, 1, 0.36, 1);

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
  const dragX = useSharedValue(0);
  const isAnimating = useSharedValue(false);

  const isCurl = settings.transition === 'curl';
  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex < pages.length - 1;

  const bookmarkSet = useMemo(() => new Set(bookmarks), [bookmarks]);

  // Yeni sayfa commit edildiğinde dragX'i tek karede sıfırla (titreme önlenir).
  useLayoutEffect(() => {
    dragX.set(0);
    isAnimating.set(false);
  }, [currentIndex, dragX, isAnimating]);

  const triggerTurnHaptic = useCallback(() => {
    Haptics.selectionAsync().catch(() => {});
  }, []);

  const commitPageChange = useCallback(
    (nextIdx: number) => {
      onChangePage(nextIdx);
    },
    [onChangePage]
  );

  const animateToPage = useCallback(
    (direction: -1 | 1) => {
      'worklet';
      if (isAnimating.get()) return;
      if (direction === 1 && !hasNext) return;
      if (direction === -1 && !hasPrev) return;

      isAnimating.set(true);
      const targetX = direction === 1 ? -width : width;
      const targetIndex = currentIndex + direction;

      scheduleOnRN(triggerTurnHaptic);
      if (hudVisible) {
        scheduleOnRN(onHideHud);
      }

      dragX.set(
        withTiming(
          targetX,
          { duration: TURN_DURATION, easing: TURN_EASING },
          (finished) => {
            if (finished) {
              scheduleOnRN(commitPageChange, targetIndex);
            } else {
              isAnimating.set(false);
            }
          }
        )
      );
    },
    [
      commitPageChange,
      currentIndex,
      dragX,
      hasNext,
      hasPrev,
      hudVisible,
      isAnimating,
      onHideHud,
      triggerTurnHaptic,
      width,
    ]
  );

  const panGesture = usePanGesture({
    activeOffsetX: [-12, 12],
    failOffsetY: [-16, 16],
    onUpdate: (event) => {
      'worklet';
      if (isAnimating.get()) return;

      let tx = event.translationX;
      if (tx > 0 && !hasPrev) {
        tx = tx * 0.22;
      } else if (tx < 0 && !hasNext) {
        tx = tx * 0.22;
      } else {
        tx = Math.max(-width, Math.min(width, tx));
      }
      dragX.set(tx);
    },
    onDeactivate: (event) => {
      'worklet';
      if (isAnimating.get()) return;

      const tx = dragX.get();
      const vx = event.velocityX;

      const shouldAdvance =
        hasNext && (tx < -width * 0.23 || (vx < -460 && tx < -16));
      const shouldRetreat =
        hasPrev && (tx > width * 0.23 || (vx > 460 && tx > 16));

      if (shouldAdvance) {
        isAnimating.set(true);
        scheduleOnRN(triggerTurnHaptic);
        if (hudVisible) {
          scheduleOnRN(onHideHud);
        }
        dragX.set(
          withTiming(
            -width,
            { duration: TURN_DURATION, easing: TURN_EASING },
            (finished) => {
              if (finished) {
                scheduleOnRN(commitPageChange, currentIndex + 1);
              } else {
                isAnimating.set(false);
              }
            }
          )
        );
      } else if (shouldRetreat) {
        isAnimating.set(true);
        scheduleOnRN(triggerTurnHaptic);
        if (hudVisible) {
          scheduleOnRN(onHideHud);
        }
        dragX.set(
          withTiming(
            width,
            { duration: TURN_DURATION, easing: TURN_EASING },
            (finished) => {
              if (finished) {
                scheduleOnRN(commitPageChange, currentIndex - 1);
              } else {
                isAnimating.set(false);
              }
            }
          )
        );
      } else if (tx !== 0) {
        dragX.set(withSpring(0, SNAP_SPRING));
      }
    },
    onFinalize: () => {
      'worklet';
      if (!isAnimating.get() && dragX.get() !== 0) {
        dragX.set(withSpring(0, SNAP_SPRING));
      }
    },
  });

  const tapGesture = useTapGesture({
    maxDeltaX: 10,
    maxDeltaY: 10,
    onDeactivate: (event) => {
      'worklet';
      if (event.canceled || isAnimating.get()) return;

      const tapX = event.x;
      const leftZone = width * 0.2;
      const rightZone = width * 0.8;

      if (tapX <= leftZone && hasPrev) {
        animateToPage(-1);
      } else if (tapX >= rightZone && hasNext) {
        animateToPage(1);
      } else {
        scheduleOnRN(onToggleHud);
      }
    },
  });

  const composedGesture = useExclusiveGestures(panGesture, tapGesture);

  // Önceki sayfa (sağa kaydırırken soldan üst katman olarak gelir)
  const prevPageStyle = useAnimatedStyle(() => {
    if (!hasPrev || dragX.value <= 0) {
      return {
        opacity: 0,
        transform: [{ translateX: -width }],
      };
    }

    const progress = interpolate(
      dragX.value,
      [0, width],
      [0, 1],
      Extrapolation.CLAMP
    );

    if (!isCurl) {
      return {
        opacity: 1,
        transform: [{ translateX: dragX.value - width }],
      };
    }

    const rotateY = interpolate(progress, [0, 1], [-7, 0], Extrapolation.CLAMP);
    return {
      opacity: 1,
      transform: [
        { perspective: 1400 },
        { translateX: dragX.value - width },
        { rotateY: `${rotateY}deg` },
      ],
    };
  });

  // Mevcut sayfa (ileri giderken üstte kayar; geri giderken altta hafifçe geriler)
  const currentPageStyle = useAnimatedStyle(() => {
    const x = dragX.value;

    if (!isCurl) {
      return {
        transform: [{ translateX: x }],
      };
    }

    if (x < 0) {
      const progress = interpolate(
        -x,
        [0, width],
        [0, 1],
        Extrapolation.CLAMP
      );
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
        transform: [
          { perspective: 1400 },
          { translateX: x },
          { rotateY: `${rotateY}deg` },
          { scale },
        ],
      };
    }

    if (x > 0 && hasPrev) {
      const progress = interpolate(
        x,
        [0, width],
        [0, 1],
        Extrapolation.CLAMP
      );
      const parallaxX = interpolate(
        progress,
        [0, 1],
        [0, width * 0.12],
        Extrapolation.CLAMP
      );
      const scale = interpolate(
        progress,
        [0, 1],
        [1, 0.972],
        Extrapolation.CLAMP
      );

      return {
        transform: [{ translateX: parallaxX }, { scale }],
      };
    }

    return {
      transform: [{ translateX: x }],
    };
  });

  // Sonraki sayfa (sola kaydırırken alttan derinlikle açılır)
  const nextPageStyle = useAnimatedStyle(() => {
    if (!hasNext || dragX.value >= 0) {
      return {
        opacity: 0,
        transform: [{ translateX: width }],
      };
    }

    if (!isCurl) {
      return {
        opacity: 1,
        transform: [{ translateX: dragX.value + width }],
      };
    }

    const progress = interpolate(
      -dragX.value,
      [0, width],
      [0, 1],
      Extrapolation.CLAMP
    );
    const parallaxX = interpolate(
      progress,
      [0, 1],
      [width * 0.12, 0],
      Extrapolation.CLAMP
    );
    const scale = interpolate(
      progress,
      [0, 1],
      [0.972, 1],
      Extrapolation.CLAMP
    );

    return {
      opacity: 1,
      transform: [{ translateX: parallaxX }, { scale }],
    };
  });

  // Üst sayfanın sağ kenarından alttaki sayfaya düşen yumuşak yaprak gölgesi
  const currentCastShadowStyle = useAnimatedStyle(() => {
    if (!isCurl || dragX.value >= 0 || !hasNext) {
      return { opacity: 0 };
    }
    const progress = interpolate(
      -dragX.value,
      [0, width],
      [0, 1],
      Extrapolation.CLAMP
    );
    const opacity = interpolate(
      progress,
      [0, 0.08, 0.85, 1],
      [0, 1, 0.75, 0],
      Extrapolation.CLAMP
    );
    return { opacity };
  });

  const prevCastShadowStyle = useAnimatedStyle(() => {
    if (!isCurl || dragX.value <= 0 || !hasPrev) {
      return { opacity: 0 };
    }
    const progress = interpolate(
      dragX.value,
      [0, width],
      [0, 1],
      Extrapolation.CLAMP
    );
    const opacity = interpolate(
      progress,
      [0, 0.08, 0.85, 1],
      [0, 1, 0.75, 0],
      Extrapolation.CLAMP
    );
    return { opacity };
  });

  // Alttaki sayfayı kaplayan hafif derinlik perdesi
  const nextScrimStyle = useAnimatedStyle(() => {
    if (!isCurl || dragX.value >= 0 || !hasNext) {
      return { opacity: 0 };
    }
    const progress = interpolate(
      -dragX.value,
      [0, width],
      [0, 1],
      Extrapolation.CLAMP
    );
    return {
      opacity: interpolate(progress, [0, 1], [0.16, 0], Extrapolation.CLAMP),
    };
  });

  const currentScrimStyle = useAnimatedStyle(() => {
    if (!isCurl || dragX.value <= 0 || !hasPrev) {
      return { opacity: 0 };
    }
    const progress = interpolate(
      dragX.value,
      [0, width],
      [0, 1],
      Extrapolation.CLAMP
    );
    return {
      opacity: interpolate(progress, [0, 1], [0, 0.16], Extrapolation.CLAMP),
    };
  });

  const prevPage = hasPrev ? pages[currentIndex - 1] : null;
  const currentPage = pages[currentIndex];
  const nextPage = hasNext ? pages[currentIndex + 1] : null;

  return (
    <GestureDetector gesture={composedGesture}>
      <View
        style={[
          styles.stage,
          { backgroundColor: theme.pageUnderlay },
        ]}
      >
        {/* Katman 1: Sonraki sayfa (altta) */}
        {nextPage ? (
          <Animated.View
            pointerEvents="none"
            style={[styles.pageLayer, styles.nextLayer, nextPageStyle]}
          >
            <BookPageView
              page={nextPage}
              totalPages={pages.length}
              theme={theme}
              settings={settings}
              isBookmarked={bookmarkSet.has(currentIndex + 1)}
              topInset={topInset}
              bottomInset={bottomInset}
            />
            <Animated.View
              pointerEvents="none"
              style={[styles.scrim, nextScrimStyle]}
            />
          </Animated.View>
        ) : null}

        {/* Katman 2: Mevcut aktif sayfa */}
        <Animated.View
          style={[styles.pageLayer, styles.currentLayer, currentPageStyle]}
        >
          <BookPageView
            page={currentPage}
            totalPages={pages.length}
            theme={theme}
            settings={settings}
            isBookmarked={bookmarkSet.has(currentIndex)}
            topInset={topInset}
            bottomInset={bottomInset}
          />
          <Animated.View
            pointerEvents="none"
            style={[styles.scrim, currentScrimStyle]}
          />
          <Animated.View
            pointerEvents="none"
            style={[styles.trailingShadowWrap, currentCastShadowStyle]}
          >
            <LinearGradient
              colors={['rgba(0,0,0,0.22)', 'rgba(0,0,0,0.06)', 'transparent']}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>
        </Animated.View>

        {/* Katman 3: Önceki sayfa (geri dönerken üstten gelir) */}
        {prevPage ? (
          <Animated.View
            pointerEvents="none"
            style={[styles.pageLayer, styles.prevLayer, prevPageStyle]}
          >
            <BookPageView
              page={prevPage}
              totalPages={pages.length}
              theme={theme}
              settings={settings}
              isBookmarked={bookmarkSet.has(currentIndex - 1)}
              topInset={topInset}
              bottomInset={bottomInset}
            />
            <Animated.View
              pointerEvents="none"
              style={[styles.trailingShadowWrap, prevCastShadowStyle]}
            >
              <LinearGradient
                colors={[
                  'rgba(0,0,0,0.22)',
                  'rgba(0,0,0,0.06)',
                  'transparent',
                ]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>
          </Animated.View>
        ) : null}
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
  nextLayer: {
    zIndex: 1,
  },
  currentLayer: {
    zIndex: 2,
  },
  prevLayer: {
    zIndex: 3,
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
