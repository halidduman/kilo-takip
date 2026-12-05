import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ReaderTheme } from '../constants/themes';
import { BookPage } from '../types/reader';

interface ContentsModalProps {
  visible: boolean;
  initialTab?: TabMode;
  pages: BookPage[];
  currentIndex: number;
  bookmarks: number[];
  theme: ReaderTheme;
  bottomInset: number;
  onSelectPage: (index: number) => void;
  onToggleBookmark: (index: number) => void;
  onClose: () => void;
}

type TabMode = 'all' | 'bookmarks';

export function ContentsModal({
  visible,
  initialTab = 'all',
  pages,
  currentIndex,
  bookmarks,
  theme,
  bottomInset,
  onSelectPage,
  onToggleBookmark,
  onClose,
}: ContentsModalProps) {
  const [tab, setTab] = useState<TabMode>(initialTab);
  const [prevVisible, setPrevVisible] = useState(visible);

  if (visible !== prevVisible) {
    setPrevVisible(visible);
    if (visible) {
      setTab(initialTab);
    }
  }

  const bookmarkSet = useMemo(() => new Set(bookmarks), [bookmarks]);

  const displayedPages = useMemo(() => {
    if (tab === 'all') {
      return pages.map((page, index) => ({ page, index }));
    }
    return bookmarks
      .map((index) => ({ page: pages[index], index }))
      .filter((entry): entry is { page: BookPage; index: number } =>
        Boolean(entry.page)
      );
  }, [bookmarks, pages, tab]);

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
              paddingBottom: Math.max(bottomInset, 12),
            },
          ]}
        >
          <View style={[styles.grabber, { backgroundColor: theme.textMuted }]} />

          <View style={styles.header}>
            <Text style={[styles.headerTitle, { color: theme.text }]}>
              İçindekiler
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

          {/* Segmented Control */}
          <View
            style={[
              styles.segmented,
              { backgroundColor: theme.background, borderColor: theme.border },
            ]}
          >
            <Pressable
              onPress={() => setTab('all')}
              style={[
                styles.segmentBtn,
                tab === 'all' && { backgroundColor: theme.accentSoft },
              ]}
            >
              <Text
                style={[
                  styles.segmentText,
                  {
                    color: tab === 'all' ? theme.accent : theme.textSecondary,
                    fontWeight: tab === 'all' ? '600' : '400',
                  },
                ]}
              >
                Sayfalar ({pages.length})
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setTab('bookmarks')}
              style={[
                styles.segmentBtn,
                tab === 'bookmarks' && { backgroundColor: theme.accentSoft },
              ]}
            >
              <Text
                style={[
                  styles.segmentText,
                  {
                    color:
                      tab === 'bookmarks' ? theme.accent : theme.textSecondary,
                    fontWeight: tab === 'bookmarks' ? '600' : '400',
                  },
                ]}
              >
                Ayraçlar ({bookmarks.length})
              </Text>
            </Pressable>
          </View>

          {displayedPages.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons
                name="bookmark-outline"
                size={28}
                color={theme.textMuted}
              />
              <Text style={[styles.emptyTitle, { color: theme.text }]}>
                Henüz ayraç eklenmedi
              </Text>
              <Text style={[styles.emptyDesc, { color: theme.textSecondary }]}>
                Okurken ekrana bir kez dokunup sağ üstteki ayraç simgesine
                basarak sayfayı kaydedebilirsiniz.
              </Text>
            </View>
          ) : (
            <FlatList
              data={displayedPages}
              keyExtractor={(item) => item.page.id}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.listContent}
              ItemSeparatorComponent={() => (
                <View
                  style={[styles.separator, { backgroundColor: theme.border }]}
                />
              )}
              renderItem={({ item }) => {
                const isActive = item.index === currentIndex;
                const isBookmarked = bookmarkSet.has(item.index);
                return (
                  <Pressable
                    onPress={() => {
                      onSelectPage(item.index);
                      onClose();
                    }}
                    style={({ pressed }) => [
                      styles.row,
                      isActive && { backgroundColor: theme.accentSoft },
                      pressed && { opacity: 0.7 },
                    ]}
                  >
                    <Text
                      style={[
                        styles.rowNumber,
                        {
                          color: isActive ? theme.accent : theme.textMuted,
                          fontWeight: isActive ? '600' : '500',
                        },
                      ]}
                    >
                      {item.page.pageNumber}
                    </Text>

                    <View style={styles.rowBody}>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.rowTitle,
                          {
                            color: isActive ? theme.accent : theme.text,
                            fontWeight: isActive ? '600' : '500',
                          },
                        ]}
                      >
                        {item.page.title}
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.rowSection,
                          { color: theme.textSecondary },
                        ]}
                      >
                        {item.page.section}
                      </Text>
                    </View>

                    <Pressable
                      onPress={() => onToggleBookmark(item.index)}
                      hitSlop={10}
                      style={styles.rowBookmarkBtn}
                    >
                      <Ionicons
                        name={isBookmarked ? 'bookmark' : 'bookmark-outline'}
                        size={17}
                        color={isBookmarked ? theme.accent : theme.textMuted}
                      />
                    </Pressable>
                  </Pressable>
                );
              }}
            />
          )}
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
    height: '74%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 20,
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
    marginBottom: 14,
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
  segmented: {
    flexDirection: 'row',
    height: 38,
    borderRadius: 11,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 3,
    gap: 3,
    marginBottom: 12,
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
  listContent: {
    paddingBottom: 20,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 10,
  },
  rowNumber: {
    width: 30,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  rowBody: {
    flex: 1,
    gap: 2,
    paddingRight: 8,
  },
  rowTitle: {
    fontSize: 15,
    letterSpacing: -0.2,
  },
  rowSection: {
    fontSize: 12,
  },
  rowBookmarkBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 40,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 15.5,
    fontWeight: '600',
    marginTop: 4,
  },
  emptyDesc: {
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
  },
});
