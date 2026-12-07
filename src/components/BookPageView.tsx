import React from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ARABIC_FONTS } from '../constants/fonts';
import { ReaderTheme } from '../constants/themes';
import { BookPage, LineSpacingId, ReaderSettings } from '../types/reader';

interface BookPageViewProps {
  page: BookPage;
  pageIndex: number;
  totalPages: number;
  theme: ReaderTheme;
  settings: ReaderSettings;
  isBookmarked: boolean;
  topInset: number;
  bottomInset: number;
}

const LINE_HEIGHT_MULTIPLIER: Record<LineSpacingId, number> = {
  compact: 1.68,
  balanced: 1.9,
  relaxed: 2.12,
};

export const BookPageView = React.memo(function BookPageView({
  page,
  pageIndex,
  totalPages,
  theme,
  settings,
  isBookmarked,
  topInset,
  bottomInset,
}: BookPageViewProps) {
  const bodyFontFamily =
    settings.fontStyle === 'serif'
      ? Platform.select({ ios: 'Georgia', android: 'serif', default: 'serif' })
      : undefined;

  const arabicFontFamily =
    ARABIC_FONTS[settings.arabicFont]?.fontFamily ??
    ARABIC_FONTS.notoNaskh.fontFamily;

  const arabicFontSize = settings.fontSize + 4;
  const arabicLineHeight = Math.round(
    arabicFontSize * LINE_HEIGHT_MULTIPLIER[settings.lineSpacing]
  );

  const safeTop = Math.max(topInset, 20);
  const safeBottom = Math.max(bottomInset, 16);
  const progressRatio = totalPages > 0 ? (pageIndex + 1) / totalPages : 0;

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Sayfa ayraç işareti: üst sağ kenarda ince manevi yeşil kurdele */}
      {isBookmarked ? (
        <View
          pointerEvents="none"
          style={[styles.ribbonWrapper, { top: safeTop - 4 }]}
        >
          <View style={[styles.ribbonBody, { backgroundColor: theme.accent }]}>
            <View
              style={[
                styles.ribbonNotch,
                { borderBottomColor: theme.background },
              ]}
            />
          </View>
        </View>
      ) : null}

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: safeTop + 26,
            paddingBottom: safeBottom + 44,
          },
          page.isCover && styles.coverScrollContent,
        ]}
        showsVerticalScrollIndicator={false}
        bounces={false}
        overScrollMode="never"
      >
        <View style={[styles.pageColumn, page.isCover && styles.coverColumn]}>
          {/* Kitap üst başlığı ve Besmele (varsa) */}
          {page.arabicTitle ? (
            <Text
              style={[
                styles.arabicTitle,
                {
                  color: theme.textSecondary,
                  fontFamily: arabicFontFamily,
                  fontSize: arabicFontSize - 2,
                  lineHeight: Math.round((arabicFontSize - 2) * 1.65),
                },
              ]}
            >
              {page.arabicTitle}
            </Text>
          ) : null}

          {page.arabicBismillah ? (
            <View style={styles.bismillahWrap}>
              <Text
                style={[
                  styles.bismillahText,
                  {
                    color: theme.accent,
                    fontFamily: arabicFontFamily,
                    fontSize: arabicFontSize,
                    lineHeight: Math.round(arabicFontSize * 1.75),
                  },
                ]}
              >
                {page.arabicBismillah}
              </Text>
              <View
                style={[
                  styles.bismillahRule,
                  { backgroundColor: theme.border },
                ]}
              />
            </View>
          ) : null}

          {/* Ana Arapça sayfa metni (yeşil vurgulu özel isimler ve dualar ile) */}
          {page.arabicBlocks && page.arabicBlocks.length > 0 ? (
            <View style={styles.arabicBlocksWrap}>
              {page.arabicBlocks.map((block, blockIdx) => (
                <Text
                  key={blockIdx}
                  style={[
                    styles.arabicParagraph,
                    {
                      color: theme.text,
                      fontFamily: arabicFontFamily,
                      fontSize: arabicFontSize,
                      lineHeight: arabicLineHeight,
                    },
                  ]}
                >
                  {block.map((span, spanIdx) => (
                    <Text
                      key={spanIdx}
                      style={
                        span.accent ? { color: theme.accent } : undefined
                      }
                    >
                      {span.text}
                    </Text>
                  ))}
                </Text>
              ))}
            </View>
          ) : null}

          {/* Ek düz metin veya Türkçe not desteği */}
          {page.paragraphs && page.paragraphs.length > 0 ? (
            <View style={styles.bodyBlock}>
              {page.paragraphs.map((paragraph, idx) => (
                <Text
                  key={idx}
                  style={[
                    styles.paragraph,
                    {
                      color: theme.textSecondary,
                      fontFamily: bodyFontFamily,
                      fontSize: settings.fontSize,
                      lineHeight: Math.round(settings.fontSize * 1.65),
                    },
                  ]}
                >
                  {paragraph}
                </Text>
              ))}
            </View>
          ) : null}

          {page.note ? (
            <View style={styles.noteBlock}>
              <View
                style={[styles.noteRule, { backgroundColor: theme.accent }]}
              />
              <Text
                style={[
                  styles.noteText,
                  {
                    color: theme.textSecondary,
                    fontFamily: bodyFontFamily,
                  },
                ]}
              >
                {page.note}
              </Text>
            </View>
          ) : null}
        </View>
      </ScrollView>

      {/* Sessiz alt bilgi: sayfa numarası ve ince ilerleme çizgisi */}
      <View
        pointerEvents="none"
        style={[styles.footer, { paddingBottom: safeBottom }]}
      >
        <Text style={[styles.pageIndicator, { color: theme.textMuted }]}>
          {page.pageNumber}
        </Text>
        <View style={[styles.progressTrack, { backgroundColor: theme.border }]}>
          <View
            style={[
              styles.progressFill,
              {
                backgroundColor: theme.accent,
                width: `${Math.min(100, Math.round(progressRatio * 100))}%`,
              },
            ]}
          />
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  coverScrollContent: {
    justifyContent: 'center',
  },
  pageColumn: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  coverColumn: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  arabicTitle: {
    textAlign: 'center',
    writingDirection: 'rtl',
    fontWeight: '500',
    marginBottom: 8,
  },
  bismillahWrap: {
    alignItems: 'center',
    marginBottom: 18,
  },
  bismillahText: {
    textAlign: 'center',
    writingDirection: 'rtl',
    fontWeight: '500',
    marginBottom: 12,
  },
  bismillahRule: {
    width: 48,
    height: StyleSheet.hairlineWidth,
  },
  arabicBlocksWrap: {
    gap: 18,
  },
  arabicParagraph: {
    textAlign: 'center',
    writingDirection: 'rtl',
    fontWeight: '400',
  },
  bodyBlock: {
    marginTop: 18,
    gap: 12,
  },
  paragraph: {
    textAlign: 'center',
  },
  noteBlock: {
    marginTop: 24,
    alignItems: 'center',
    gap: 10,
  },
  noteRule: {
    width: 24,
    height: 1.5,
    borderRadius: 1,
    opacity: 0.65,
  },
  noteText: {
    fontSize: 13,
    lineHeight: 20,
    fontStyle: 'italic',
    textAlign: 'center',
  },
  footer: {
    position: 'absolute',
    left: 28,
    right: 28,
    bottom: 0,
    alignItems: 'center',
    gap: 7,
  },
  pageIndicator: {
    fontSize: 11.5,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
    letterSpacing: 0.5,
  },
  progressTrack: {
    width: 48,
    height: 2,
    borderRadius: 1,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 1,
  },
  ribbonWrapper: {
    position: 'absolute',
    right: 24,
    zIndex: 10,
  },
  ribbonBody: {
    width: 14,
    height: 28,
    borderBottomLeftRadius: 1,
    borderBottomRightRadius: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  ribbonNotch: {
    width: 0,
    height: 0,
    borderLeftWidth: 7,
    borderRightWidth: 7,
    borderBottomWidth: 6,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
});
