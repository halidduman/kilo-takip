import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useEffect } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { ARABIC_FONTS } from '../constants/fonts';
import { ReaderTheme } from '../constants/themes';
import { BookPage, ReaderSettings } from '../types/reader';

interface MainMenuProps {
  bookTitle: string;
  bookSubtitle: string;
  currentPage: BookPage;
  currentIndex: number;
  theme: ReaderTheme;
  settings: ReaderSettings;
  topInset: number;
  bottomInset: number;
  onStartReading: () => void;
  onRestartReading: () => void;
  onOpenSettings: () => void;
}

const ENTRANCE_EASING = Easing.bezier(0.22, 1, 0.36, 1);

export function MainMenu({
  bookTitle,
  bookSubtitle,
  currentPage,
  currentIndex,
  theme,
  settings,
  topInset,
  bottomInset,
  onStartReading,
  onRestartReading,
  onOpenSettings,
}: MainMenuProps) {
  const emblemOpacity = useSharedValue(0);
  const emblemScale = useSharedValue(0.88);
  const breatheScale = useSharedValue(1);

  const headerOpacity = useSharedValue(0);
  const headerY = useSharedValue(14);

  const ctaOpacity = useSharedValue(0);
  const ctaY = useSharedValue(14);
  const ctaPressScale = useSharedValue(1);

  useEffect(() => {
    emblemOpacity.set(
      withTiming(1, { duration: 650, easing: ENTRANCE_EASING })
    );
    emblemScale.set(withTiming(1, { duration: 750, easing: ENTRANCE_EASING }));

    // Yavaş, dingin nefes ritmi
    breatheScale.set(
      withDelay(
        800,
        withRepeat(
          withTiming(1.045, {
            duration: 4200,
            easing: Easing.inOut(Easing.sin),
          }),
          -1,
          true
        )
      )
    );

    headerOpacity.set(
      withDelay(140, withTiming(1, { duration: 600, easing: ENTRANCE_EASING }))
    );
    headerY.set(
      withDelay(140, withTiming(0, { duration: 650, easing: ENTRANCE_EASING }))
    );

    ctaOpacity.set(
      withDelay(280, withTiming(1, { duration: 550, easing: ENTRANCE_EASING }))
    );
    ctaY.set(
      withDelay(280, withTiming(0, { duration: 600, easing: ENTRANCE_EASING }))
    );
  }, [
    breatheScale,
    ctaOpacity,
    ctaY,
    emblemOpacity,
    emblemScale,
    headerOpacity,
    headerY,
  ]);

  const emblemStyle = useAnimatedStyle(() => ({
    opacity: emblemOpacity.get(),
    transform: [{ scale: emblemScale.get() * breatheScale.get() }],
  }));

  const headerStyle = useAnimatedStyle(() => ({
    opacity: headerOpacity.get(),
    transform: [{ translateY: headerY.get() }],
  }));

  const ctaStyle = useAnimatedStyle(() => ({
    opacity: ctaOpacity.get(),
    transform: [
      { translateY: ctaY.get() },
      { scale: ctaPressScale.get() },
    ],
  }));

  const serifFont = Platform.select({
    ios: 'Georgia',
    android: 'serif',
    default: 'serif',
  });

  const arabicFontFamily =
    ARABIC_FONTS[settings.arabicFont]?.fontFamily ??
    ARABIC_FONTS.notoNaskh.fontFamily;

  const hasProgress = currentIndex > 0;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.background,
          paddingTop: Math.max(topInset, 24),
          paddingBottom: Math.max(bottomInset, 24),
        },
      ]}
    >
      <View style={styles.centerContent}>
        <Animated.View style={[styles.emblemWrap, emblemStyle]}>
          <View
            style={[
              styles.emblemSquare,
              { borderColor: theme.accent, opacity: 0.45 },
            ]}
          />
          <View
            style={[
              styles.emblemSquare,
              styles.emblemSquareRotated,
              { borderColor: theme.accent, opacity: 0.75 },
            ]}
          />
          <View
            style={[styles.emblemDot, { backgroundColor: theme.accent }]}
          />
        </Animated.View>

        <Animated.View style={[styles.titleBlock, headerStyle]}>
          <Text
            style={[
              styles.bismillah,
              { color: theme.accent, fontFamily: arabicFontFamily },
            ]}
          >
            بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيمِ
          </Text>

          <Text
            style={[
              styles.title,
              { color: theme.text, fontFamily: serifFont },
            ]}
          >
            {bookTitle}
          </Text>

          <View
            style={[styles.titleRule, { backgroundColor: theme.accent }]}
          />

          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            {bookSubtitle}
          </Text>
        </Animated.View>

        <Animated.View style={[styles.ctaBlock, ctaStyle]}>
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(
                () => {}
              );
              onStartReading();
            }}
            onPressIn={() => {
              ctaPressScale.set(
                withSpring(0.965, { damping: 18, stiffness: 320 })
              );
            }}
            onPressOut={() => {
              ctaPressScale.set(
                withSpring(1, { damping: 18, stiffness: 320 })
              );
            }}
            style={[
              styles.primaryButton,
              { backgroundColor: theme.accent },
            ]}
          >
            <View style={styles.primaryButtonInner}>
              <Text
                style={[
                  styles.primaryButtonText,
                  { color: theme.accentText },
                ]}
              >
                {hasProgress ? 'Okumaya Devam Et' : 'Oku'}
              </Text>
              {hasProgress ? (
                <Text
                  style={[
                    styles.primaryButtonSub,
                    { color: theme.accentText },
                  ]}
                >
                  Sayfa {currentPage.pageNumber} · {currentPage.section}
                </Text>
              ) : null}
            </View>
            <Ionicons
              name="arrow-forward"
              size={18}
              color={theme.accentText}
            />
          </Pressable>

          <Pressable
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              onOpenSettings();
            }}
            style={({ pressed }) => [
              styles.settingsButton,
              {
                borderColor: theme.border,
                backgroundColor: theme.surface,
              },
              pressed && { opacity: 0.65 },
            ]}
          >
            <Ionicons
              name="options-outline"
              size={17}
              color={theme.textSecondary}
            />
            <Text style={[styles.settingsButtonText, { color: theme.text }]}>
              Ayarlar
            </Text>
          </Pressable>

          {hasProgress ? (
            <Pressable
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                onRestartReading();
              }}
              hitSlop={10}
              style={({ pressed }) => [
                styles.restartBtn,
                pressed && { opacity: 0.5 },
              ]}
            >
              <Text
                style={[styles.restartText, { color: theme.textSecondary }]}
              >
                Baştan Başla
              </Text>
            </Pressable>
          ) : null}
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 28,
    justifyContent: 'center',
  },
  centerContent: {
    alignItems: 'center',
    width: '100%',
    maxWidth: 400,
    alignSelf: 'center',
  },
  emblemWrap: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
  },
  emblemSquare: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderWidth: 1.2,
    borderRadius: 2,
  },
  emblemSquareRotated: {
    transform: [{ rotate: '45deg' }],
  },
  emblemDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  titleBlock: {
    alignItems: 'center',
    marginBottom: 42,
  },
  bismillah: {
    fontSize: 22,
    lineHeight: 40,
    textAlign: 'center',
    writingDirection: 'rtl',
    marginBottom: 14,
  },
  title: {
    fontSize: 28,
    lineHeight: 36,
    fontWeight: '600',
    letterSpacing: -0.4,
    textAlign: 'center',
    marginBottom: 16,
  },
  titleRule: {
    width: 28,
    height: 1.5,
    borderRadius: 1,
    opacity: 0.7,
    marginBottom: 14,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    letterSpacing: 0.1,
  },
  ctaBlock: {
    width: '100%',
    alignItems: 'center',
    gap: 14,
  },
  primaryButton: {
    width: '100%',
    maxWidth: 270,
    minHeight: 54,
    borderRadius: 27,
    paddingHorizontal: 24,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  primaryButtonInner: {
    flex: 1,
    paddingRight: 10,
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  primaryButtonSub: {
    fontSize: 11.5,
    opacity: 0.85,
    marginTop: 1,
    fontVariant: ['tabular-nums'],
  },
  settingsButton: {
    width: '100%',
    maxWidth: 270,
    height: 46,
    borderRadius: 23,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  settingsButtonText: {
    fontSize: 15,
    fontWeight: '500',
    letterSpacing: -0.2,
  },
  restartBtn: {
    paddingVertical: 6,
    paddingHorizontal: 14,
  },
  restartText: {
    fontSize: 13.5,
    fontWeight: '500',
  },
});
