import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ARABIC_FONT_ORDER, ARABIC_FONTS } from '../constants/fonts';
import { READER_THEMES, ReaderTheme, THEME_ORDER } from '../constants/themes';
import {
  ArabicFontId,
  LineSpacingId,
  PageTransitionId,
  ReaderSettings,
  ThemeId,
} from '../types/reader';

interface SettingsModalProps {
  visible: boolean;
  settings: ReaderSettings;
  theme: ReaderTheme;
  bottomInset: number;
  onUpdateSettings: (partial: Partial<ReaderSettings>) => void;
  onClose: () => void;
}

const FONT_MIN = 14;
const FONT_MAX = 26;

export function SettingsModal({
  visible,
  settings,
  theme,
  bottomInset,
  onUpdateSettings,
  onClose,
}: SettingsModalProps) {
  const selectTheme = (id: ThemeId) => {
    Haptics.selectionAsync().catch(() => {});
    onUpdateSettings({ theme: id });
  };

  const adjustFontSize = (delta: number) => {
    const next = Math.max(
      FONT_MIN,
      Math.min(FONT_MAX, settings.fontSize + delta)
    );
    if (next === settings.fontSize) return;
    Haptics.selectionAsync().catch(() => {});
    onUpdateSettings({ fontSize: next });
  };

  const selectArabicFont = (arabicFont: ArabicFontId) => {
    if (settings.arabicFont === arabicFont) return;
    Haptics.selectionAsync().catch(() => {});
    onUpdateSettings({ arabicFont });
  };

  const selectLineSpacing = (lineSpacing: LineSpacingId) => {
    if (settings.lineSpacing === lineSpacing) return;
    Haptics.selectionAsync().catch(() => {});
    onUpdateSettings({ lineSpacing });
  };

  const selectTransition = (transition: PageTransitionId) => {
    if (settings.transition === transition) return;
    Haptics.selectionAsync().catch(() => {});
    onUpdateSettings({ transition });
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />

        <View
          style={[
            styles.sheet,
            {
              backgroundColor: theme.surface,
              borderTopColor: theme.border,
              paddingBottom: Math.max(bottomInset, 16) + 8,
            },
          ]}
        >
          <View style={[styles.grabber, { backgroundColor: theme.textMuted }]} />

          <View style={styles.header}>
            <Text style={[styles.headerTitle, { color: theme.text }]}>
              Okuma Ayarları
            </Text>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              style={({ pressed }) => [
                styles.closeButton,
                { backgroundColor: theme.border },
                pressed && { opacity: 0.6 },
              ]}
            >
              <Ionicons name="close" size={16} color={theme.text} />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            {/* Tema Rengi */}
            <View style={styles.section}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                TEMA RENGİ
              </Text>
              <View style={styles.themeRow}>
                {THEME_ORDER.map((id) => {
                  const item = READER_THEMES[id];
                  const selected = settings.theme === id;
                  return (
                    <Pressable
                      key={id}
                      onPress={() => selectTheme(id)}
                      style={styles.themeOption}
                    >
                      <View
                        style={[
                          styles.swatchOuter,
                          {
                            borderColor: selected
                              ? theme.accent
                              : 'transparent',
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.swatchInner,
                            {
                              backgroundColor: item.swatchColor,
                              borderColor: item.swatchBorder,
                            },
                          ]}
                        >
                          {selected ? (
                            <Ionicons
                              name="checkmark"
                              size={16}
                              color={item.accent}
                            />
                          ) : null}
                        </View>
                      </View>
                      <Text
                        style={[
                          styles.themeName,
                          {
                            color: selected ? theme.accent : theme.textSecondary,
                            fontWeight: selected ? '600' : '400',
                          },
                        ]}
                      >
                        {item.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Arapça Harekeli Yazı Tipi */}
            <View style={styles.section}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                ARAPÇA YAZI TİPİ (HAREKELİ)
              </Text>
              <View style={styles.fontGrid}>
                {ARABIC_FONT_ORDER.map((id) => {
                  const opt = ARABIC_FONTS[id];
                  const active = settings.arabicFont === id;
                  return (
                    <Pressable
                      key={id}
                      onPress={() => selectArabicFont(id)}
                      style={[
                        styles.fontCard,
                        {
                          backgroundColor: active
                            ? theme.accentSoft
                            : theme.background,
                          borderColor: active ? theme.accent : theme.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.fontSample,
                          {
                            color: active ? theme.accent : theme.text,
                            fontFamily: opt.fontFamily,
                          },
                        ]}
                      >
                        بِسْمِ اللّٰهِ
                      </Text>
                      <Text
                        style={[
                          styles.fontLabel,
                          {
                            color: active ? theme.accent : theme.text,
                            fontWeight: active ? '600' : '500',
                          },
                        ]}
                      >
                        {opt.label}
                      </Text>
                      <Text
                        style={[
                          styles.fontSub,
                          { color: theme.textSecondary },
                        ]}
                      >
                        {opt.subtitle}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Yazı Boyutu */}
            <View style={styles.section}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                YAZI BOYUTU
              </Text>
              <View
                style={[
                  styles.stepperRow,
                  {
                    backgroundColor: theme.background,
                    borderColor: theme.border,
                  },
                ]}
              >
                <Pressable
                  onPress={() => adjustFontSize(-1)}
                  disabled={settings.fontSize <= FONT_MIN}
                  style={({ pressed }) => [
                    styles.stepperButton,
                    settings.fontSize <= FONT_MIN && { opacity: 0.3 },
                    pressed && { opacity: 0.5 },
                  ]}
                >
                  <Text style={[styles.stepperMinor, { color: theme.text }]}>
                    A
                  </Text>
                </Pressable>

                <View
                  style={[styles.dividerV, { backgroundColor: theme.border }]}
                />

                <Text
                  style={[styles.fontSizeValue, { color: theme.textSecondary }]}
                >
                  {settings.fontSize} pt
                </Text>

                <View
                  style={[styles.dividerV, { backgroundColor: theme.border }]}
                />

                <Pressable
                  onPress={() => adjustFontSize(1)}
                  disabled={settings.fontSize >= FONT_MAX}
                  style={({ pressed }) => [
                    styles.stepperButton,
                    settings.fontSize >= FONT_MAX && { opacity: 0.3 },
                    pressed && { opacity: 0.5 },
                  ]}
                >
                  <Text style={[styles.stepperMajor, { color: theme.text }]}>
                    A
                  </Text>
                </Pressable>
              </View>
            </View>

            {/* Satır Aralığı & Sayfa Geçişi */}
            <View style={styles.section}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                SATIR ARALIĞI
              </Text>
              <View
                style={[
                  styles.segmented,
                  {
                    backgroundColor: theme.background,
                    borderColor: theme.border,
                  },
                ]}
              >
                {(
                  [
                    { id: 'compact', label: 'Sıkı' },
                    { id: 'balanced', label: 'Dengeli' },
                    { id: 'relaxed', label: 'Ferah' },
                  ] as const
                ).map((opt) => {
                  const active = settings.lineSpacing === opt.id;
                  return (
                    <Pressable
                      key={opt.id}
                      onPress={() => selectLineSpacing(opt.id)}
                      style={[
                        styles.segmentBtn,
                        active && { backgroundColor: theme.accentSoft },
                      ]}
                    >
                      <Text
                        style={[
                          styles.segmentText,
                          {
                            color: active ? theme.accent : theme.textSecondary,
                            fontWeight: active ? '600' : '400',
                          },
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.sectionLast}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                SAYFA GEÇİŞ ANİMASYONU
              </Text>
              <View
                style={[
                  styles.segmented,
                  {
                    backgroundColor: theme.background,
                    borderColor: theme.border,
                  },
                ]}
              >
                {(
                  [
                    { id: 'curl', label: 'Yaprak' },
                    { id: 'slide', label: 'Kaydırma' },
                  ] as const
                ).map((opt) => {
                  const active = settings.transition === opt.id;
                  return (
                    <Pressable
                      key={opt.id}
                      onPress={() => selectTransition(opt.id)}
                      style={[
                        styles.segmentBtn,
                        active && { backgroundColor: theme.accentSoft },
                      ]}
                    >
                      <Text
                        style={[
                          styles.segmentText,
                          {
                            color: active ? theme.accent : theme.textSecondary,
                            fontWeight: active ? '600' : '400',
                          },
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.34)',
  },
  sheet: {
    maxHeight: '86%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 22,
    paddingTop: 10,
  },
  grabber: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    opacity: 0.35,
    marginBottom: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: -0.3,
  },
  closeButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: {
    marginBottom: 18,
  },
  sectionLast: {
    marginBottom: 6,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.9,
    marginBottom: 9,
  },
  themeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  themeOption: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  swatchOuter: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 2,
    padding: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchInner: {
    width: '100%',
    height: '100%',
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeName: {
    fontSize: 12,
  },
  fontGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  fontCard: {
    width: '48.5%',
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: 10,
    paddingHorizontal: 12,
    alignItems: 'center',
    gap: 2,
  },
  fontSample: {
    fontSize: 20,
    lineHeight: 32,
    writingDirection: 'rtl',
  },
  fontLabel: {
    fontSize: 13,
  },
  fontSub: {
    fontSize: 11,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 42,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  stepperButton: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperMinor: {
    fontSize: 13,
    fontWeight: '500',
  },
  stepperMajor: {
    fontSize: 20,
    fontWeight: '500',
  },
  fontSizeValue: {
    width: 72,
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
  dividerV: {
    width: StyleSheet.hairlineWidth,
    height: 22,
  },
  segmented: {
    flexDirection: 'row',
    height: 38,
    borderRadius: 11,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 3,
    gap: 3,
  },
  segmentBtn: {
    flex: 1,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentText: {
    fontSize: 13,
  },
});
