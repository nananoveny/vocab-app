import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { Audio } from 'expo-av';

import { OxfordWordCard } from '@/components/oxford-word-card';
import { VocabularyCard } from '@/components/vocabulary-card';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import rawOxfordWords from '@/data/oxford-3000.json';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useOxfordProgress } from '@/hooks/use-oxford-progress';
import { lookupWord } from '@/services/dictionary';
import type { OxfordLevel, OxfordWord } from '@/types/oxford';
import { OXFORD_LEVELS } from '@/types/oxford';
import type { VocabularyEntry } from '@/types/vocabulary';

const OXFORD_WORDS = rawOxfordWords as OxfordWord[];

function normalize(word: string) {
  return word.trim().toLowerCase();
}

const FILTER_PRESETS = [
  {
    id: 'favourites',
    label: 'Yêu thích',
    icon: 'heart.fill' as const,
  },
  {
    id: 'unlearned',
    label: 'Chưa học',
    icon: 'sparkles' as const,
  },
];

export default function OxfordLearningScreen() {
  const colorScheme = useColorScheme();
  const palette = Colors[colorScheme ?? 'light'];
  const isDark = colorScheme === 'dark';

  const [search, setSearch] = useState('');
  const [selectedLevels, setSelectedLevels] = useState<Set<OxfordLevel>>(
    new Set(OXFORD_LEVELS),
  );
  const [showFavourites, setShowFavourites] = useState(false);
  const [showOnlyUnlearned, setShowOnlyUnlearned] = useState(false);
  const [selectedWord, setSelectedWord] = useState<OxfordWord | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailEntry, setDetailEntry] = useState<VocabularyEntry | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);
  const soundRef = useRef<Audio.Sound | null>(null);
  const [audioReady, setAudioReady] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  const uniqueWords = useMemo(() => {
    const seen = new Set<string>();
    return OXFORD_WORDS.filter((item) => {
      const key = normalize(item.headword);
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
  }, []);

  const {
    loading: progressLoading,
    favourites,
    learnedWords,
    toggleFavourite,
    toggleLearned,
    isFavourite,
    isLearned,
    stats,
  } = useOxfordProgress(uniqueWords);

  const filteredWords = useMemo(() => {
    const query = search.trim().toLowerCase();
    return uniqueWords.filter((word) => {
      if (!selectedLevels.has(word.level)) {
        return false;
      }
      const key = normalize(word.headword);
      if (showFavourites && !favourites.has(key)) {
        return false;
      }
      if (showOnlyUnlearned && learnedWords.has(key)) {
        return false;
      }
      if (query) {
        return (
          word.headword.toLowerCase().includes(query) ||
          word.descriptor.toLowerCase().includes(query)
        );
      }
      return true;
    });
  }, [
    favourites,
    learnedWords,
    search,
    selectedLevels,
    showFavourites,
    showOnlyUnlearned,
    uniqueWords,
  ]);

  const wordsByLevel = useMemo(() => {
    return OXFORD_LEVELS.map((level) => ({
      level,
      total: stats.groupedByLevel[level] ?? 0,
      learned: stats.learnedByLevel[level] ?? 0,
    }));
  }, [stats.groupedByLevel, stats.learnedByLevel]);

  useEffect(() => {
    if (!selectedWord) {
      setDetailEntry(null);
      setDetailError(null);
      return;
    }

    let active = true;
    setDetailLoading(true);
    setDetailEntry(null);
    setDetailError(null);

    lookupWord(selectedWord.headword)
      .then((entries) => {
        if (!active) return;
        if (entries.length) {
          setDetailEntry(entries[0]);
        } else {
          setDetailError('Chưa có dữ liệu chi tiết cho từ này.');
        }
      })
      .catch(() => {
        if (!active) return;
        setDetailError('Không thể tải dữ liệu từ điển. Thử lại sau nhé!');
      })
      .finally(() => {
        if (!active) return;
        setDetailLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedWord]);

  const handleToggleLevel = (level: OxfordLevel) => {
    setSelectedLevels((prev) => {
      const next = new Set(prev);
      if (next.has(level)) {
        next.delete(level);
      } else {
        next.add(level);
      }
      return next.size === 0 ? new Set([level]) : next;
    });
  };

  const handleCloseDetail = () => {
    setSelectedWord(null);
    setDetailEntry(null);
    setDetailError(null);
  };

  useEffect(() => {
    let cancelled = false;

    async function setupSound() {
      if (soundRef.current) {
        try {
          await soundRef.current.unloadAsync();
        } catch {
          // ignore unload error
        }
        soundRef.current = null;
      }

      setAudioReady(false);
      setIsPlayingAudio(false);

      const audioUrl = detailEntry?.audioUrl;
      if (!audioUrl) {
        return;
      }

      try {
        const { sound } = await Audio.Sound.createAsync(
          { uri: audioUrl },
          { shouldPlay: false },
        );

        if (cancelled) {
          await sound.unloadAsync();
          return;
        }

        soundRef.current = sound;
        setAudioReady(true);

        sound.setOnPlaybackStatusUpdate((status) => {
          if (!status.isLoaded) {
            return;
          }
          setIsPlayingAudio(status.isPlaying ?? false);
        });
      } catch {
        // ignore load error
      }
    }

    setupSound();

    return () => {
      cancelled = true;
      const sound = soundRef.current;
      if (sound) {
        sound.unloadAsync().catch(() => {});
        soundRef.current = null;
      }
    };
  }, [detailEntry?.audioUrl]);

  const handlePlayAudio = useCallback(async () => {
    const sound = soundRef.current;
    if (!sound) {
      return;
    }
    try {
      await sound.replayAsync();
    } catch (error) {
      console.warn('Không thể phát âm thanh', error);
    }
  }, []);

  return (
    <ThemedView style={styles.wrapper}>
      <FlatList
        data={filteredWords}
        keyExtractor={(item) => item.headword}
        contentContainerStyle={styles.listContainer}
        ListHeaderComponent={
          <View style={styles.header}>
            <View
              style={[
                styles.hero,
                {
                  backgroundColor: isDark ? 'rgba(30,41,59,0.85)' : '#e0f2fe',
                },
              ]}>
              <View style={styles.heroText}>
                <ThemedText
                  type="subtitle"
                  style={[styles.heroSubtitle, { color: palette.tint }]}>
                  Lộ trình Oxford 3000™
                </ThemedText>
                <ThemedText type="title" style={styles.heroTitle}>
                  3.000 Từ vựng cốt lõi
                </ThemedText>
                <ThemedText style={styles.heroDescription}>
                  Học từ vựng chuẩn CEFR A1 → B2 với hình ảnh minh hoạ, đánh dấu tiến độ và ôn
                  luyện thông minh.
                </ThemedText>
              </View>
              <View style={styles.progressCard}>
                <View style={styles.progressHeader}>
                  <IconSymbol name="sparkles" size={22} color="#facc15" />
                  <ThemedText style={styles.progressLabel}>Tiến độ hiện tại</ThemedText>
                </View>
                <ThemedText type="title" style={styles.progressValue}>
                  {stats.learned}/{stats.total}
                </ThemedText>
                <View style={styles.progressBarTrack}>
                  <View
                    style={[
                      styles.progressBarFill,
                      {
                        width: `${
                          stats.total ? Math.round((stats.learned / stats.total) * 100) : 0
                        }%`,
                      },
                    ]}
                  />
                </View>
                {progressLoading ? (
                  <View style={styles.progressLoading}>
                    <ActivityIndicator size="small" color="#facc15" />
                    <ThemedText style={styles.progressHint}>Đang tải tiến độ...</ThemedText>
                  </View>
                ) : (
                  <ThemedText style={styles.progressHint}>
                    {stats.total
                      ? `Hoàn thành ${Math.round((stats.learned / stats.total) * 100)}% bộ từ`
                      : 'Bắt đầu hôm nay nhé!'}
                  </ThemedText>
                )}
              </View>
            </View>

            <View
              style={[
                styles.searchBox,
                {
                  borderColor: isDark ? 'rgba(148,163,184,0.4)' : '#cbd5f5',
                  backgroundColor: isDark ? 'rgba(15,23,42,0.8)' : '#ffffff',
                },
              ]}>
              <IconSymbol name="magnifyingglass" size={20} color={palette.icon} />
              <TextInput
                placeholder="Tìm theo từ hoặc từ loại (ví dụ: adjective, noun...)"
                placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
                value={search}
                onChangeText={setSearch}
                autoCapitalize="none"
                autoCorrect={false}
                style={[styles.searchInput, { color: palette.text }]}
              />
              {search ? (
                <Pressable onPress={() => setSearch('')} hitSlop={12}>
                  <IconSymbol name="xmark.circle.fill" size={20} color={palette.icon} />
                </Pressable>
              ) : null}
            </View>

            <View style={styles.filterSection}>
              <View style={styles.levelRow}>
                {OXFORD_LEVELS.map((level) => {
                  const active = selectedLevels.has(level);
                  return (
                    <Pressable
                      key={level}
                      onPress={() => handleToggleLevel(level)}
                      style={({ pressed }) => [
                        styles.levelChip,
                        {
                          backgroundColor: active
                            ? isDark
                              ? 'rgba(96,165,250,0.3)'
                              : '#dbeafe'
                            : isDark
                              ? 'rgba(15,23,42,0.9)'
                              : '#f1f5f9',
                          borderColor: active ? palette.tint : 'transparent',
                        },
                        pressed && { opacity: 0.75 },
                      ]}>
                      <ThemedText
                        style={[
                          styles.levelChipText,
                          {
                            color: active
                              ? palette.tint
                              : isDark
                                ? '#cbd5f5'
                                : '#475569',
                          },
                        ]}>
                        {level}
                      </ThemedText>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.quickFilters}>
                {FILTER_PRESETS.map((filter) => {
                  const active =
                    (filter.id === 'favourites' && showFavourites) ||
                    (filter.id === 'unlearned' && showOnlyUnlearned);
                  return (
                    <Pressable
                      key={filter.id}
                      onPress={() => {
                        if (filter.id === 'favourites') {
                          setShowFavourites((prev) => !prev);
                        }
                        if (filter.id === 'unlearned') {
                          setShowOnlyUnlearned((prev) => !prev);
                        }
                      }}
                      style={({ pressed }) => [
                        styles.filterButton,
                        {
                          backgroundColor: active
                            ? isDark
                              ? 'rgba(30,64,175,0.2)'
                              : '#dbe4ff'
                            : isDark
                              ? 'rgba(15,23,42,0.8)'
                              : '#ffffff',
                          borderColor: active ? palette.tint : 'rgba(148,163,184,0.3)',
                        },
                        pressed && { opacity: 0.75 },
                      ]}>
                      <IconSymbol
                        name={filter.icon}
                        size={18}
                        color={active ? palette.tint : palette.icon}
                      />
                      <ThemedText
                        style={[
                          styles.filterButtonText,
                          {
                            color: active
                              ? palette.tint
                              : isDark
                                ? '#cbd5f5'
                                : '#475569',
                          },
                        ]}>
                        {filter.label}
                      </ThemedText>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View
              style={[
                styles.statBoard,
                { backgroundColor: isDark ? 'rgba(15,23,42,0.85)' : '#ffffff' },
              ]}>
              {wordsByLevel.map((item) => (
                <View key={item.level} style={styles.statItem}>
                  <ThemedText style={styles.statLevel}>{item.level}</ThemedText>
                  <View style={styles.statProgress}>
                    <View style={styles.statProgressTrack}>
                      <View
                        style={[
                          styles.statProgressFill,
                          {
                            width: `${
                              item.total
                                ? Math.min(100, (item.learned / item.total) * 100)
                                : 0
                            }%`,
                          },
                        ]}
                      />
                    </View>
                    <ThemedText style={styles.statNumbers}>
                      {item.learned}/{item.total}
                    </ThemedText>
                  </View>
                </View>
              ))}
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <IconSymbol name="line.3.horizontal.decrease.circle" size={48} color={palette.icon} />
            <ThemedText type="subtitle">Không tìm thấy từ phù hợp</ThemedText>
            <ThemedText style={styles.emptyCaption}>
              Thử bỏ bớt bộ lọc hoặc tìm với từ khoá khác nhé.
            </ThemedText>
          </View>
        }
        renderItem={({ item }) => (
          <OxfordWordCard
            word={item}
            learnt={isLearned(item.headword)}
            favourite={isFavourite(item.headword)}
            onPress={() => setSelectedWord(item)}
            onToggleFavourite={() => toggleFavourite(item.headword)}
            onToggleLearned={() => toggleLearned(item.headword)}
          />
        )}
      />

      <Modal visible={!!selectedWord} transparent animationType="slide" onRequestClose={handleCloseDetail}>
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={handleCloseDetail} />
          <View
            style={[
              styles.modalContent,
              { backgroundColor: isDark ? 'rgba(15,23,42,0.96)' : '#ffffff' },
            ]}>
            <View style={styles.modalHeader}>
              <ThemedText type="title">Từ vựng chi tiết</ThemedText>
              <Pressable onPress={handleCloseDetail} hitSlop={12}>
                <IconSymbol name="xmark.circle.fill" size={26} color={palette.icon} />
              </Pressable>
            </View>

            {selectedWord ? (
              <View style={styles.modalWordMeta}>
                <View>
                  <ThemedText type="subtitle" style={styles.modalWord}>
                    {selectedWord.headword}
                  </ThemedText>
                  <ThemedText style={styles.modalDescriptor}>{selectedWord.descriptor}</ThemedText>
                </View>
                <View style={styles.modalMetaRight}>
                  <View style={styles.modalLevelPill}>
                    <IconSymbol name="sparkles" size={18} color={palette.tint} />
                    <ThemedText
                      style={[styles.modalLevelText, { color: palette.tint }]}>
                      CEFR {selectedWord.level}
                    </ThemedText>
                  </View>
                  {detailEntry?.audioUrl ? (
                    <Pressable
                      onPress={handlePlayAudio}
                      disabled={!audioReady}
                      style={({ pressed }) => [
                        styles.modalAudioButton,
                        !audioReady && styles.modalAudioButtonDisabled,
                        pressed && audioReady && { opacity: 0.7 },
                      ]}>
                      {audioReady ? (
                        <IconSymbol
                          name="speaker.wave.2.fill"
                          size={20}
                          color={isPlayingAudio ? palette.tint : palette.icon}
                        />
                      ) : (
                        <ActivityIndicator size="small" color={palette.tint} />
                      )}
                    </Pressable>
                  ) : null}
                </View>
              </View>
            ) : null}

            <View style={styles.modalBody}>
              {selectedWord?.examples?.length ? (
                <View style={styles.modalExamples}>
                  <ThemedText
                    style={[
                      styles.modalExamplesTitle,
                      { color: isDark ? '#e2e8f0' : '#0f172a' },
                    ]}>
                    Ví dụ nhanh
                  </ThemedText>
                  {selectedWord.examples.slice(0, 2).map((example, index) => (
                    <ThemedText
                      key={index}
                      style={[
                        styles.modalExampleText,
                        { color: isDark ? '#cbd5f5' : '#475569' },
                      ]}>
                      • {example}
                    </ThemedText>
                  ))}
                </View>
              ) : null}

              {detailLoading ? (
                <View style={styles.modalState}>
                  <ActivityIndicator size="small" color={palette.tint} />
                  <ThemedText style={styles.modalStateText}>
                    Đang tra cứu dữ liệu từ điển...
                  </ThemedText>
                </View>
              ) : detailError ? (
                <View style={styles.modalState}>
                  <IconSymbol name="exclamationmark.triangle.fill" size={22} color="#f97316" />
                  <ThemedText style={styles.modalStateText}>{detailError}</ThemedText>
                </View>
              ) : detailEntry ? (
                <View style={styles.modalEntry}>
                  <VocabularyCard entry={detailEntry} />
                </View>
              ) : null}
            </View>
          </View>
        </View>
      </Modal>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
  },
  listContainer: {
    padding: 20,
    paddingBottom: 32,
  },
  header: {
    gap: 20,
    marginBottom: 12,
  },
  hero: {
    borderRadius: 24,
    padding: 24,
    gap: 24,
  },
  heroText: {
    gap: 8,
  },
  heroSubtitle: {
    fontSize: 16,
  },
  heroTitle: {
    fontSize: 30,
    lineHeight: 34,
  },
  heroDescription: {
    fontSize: 16,
    lineHeight: 22,
  },
  progressCard: {
    borderRadius: 20,
    padding: 16,
    backgroundColor: 'rgba(15,23,42,0.6)',
    gap: 10,
  },
  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  progressLabel: {
    fontSize: 15,
    color: '#e2e8f0',
  },
  progressValue: {
    color: '#facc15',
  },
  progressBarTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(226,232,240,0.3)',
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#facc15',
    borderRadius: 999,
  },
  progressHint: {
    fontSize: 13,
    color: '#e2e8f0',
  },
  progressLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#1e293b',
  },
  filterSection: {
    gap: 16,
  },
  levelRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  levelChip: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 999,
    borderWidth: 1,
  },
  levelChipText: {
    fontWeight: '700',
    letterSpacing: 1,
  },
  quickFilters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
  },
  filterButtonText: {
    fontWeight: '600',
  },
  statBoard: {
    borderRadius: 20,
    padding: 20,
    gap: 16,
    borderWidth: 1,
    borderColor: 'rgba(148,163,184,0.2)',
  },
  statItem: {
    gap: 8,
  },
  statLevel: {
    fontSize: 16,
    fontWeight: '700',
  },
  statProgress: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  statProgressTrack: {
    flex: 1,
    height: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(148,163,184,0.25)',
    overflow: 'hidden',
  },
  statProgressFill: {
    height: '100%',
    backgroundColor: '#60a5fa',
    borderRadius: 999,
  },
  statNumbers: {
    fontSize: 14,
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    gap: 12,
    padding: 40,
  },
  emptyCaption: {
    textAlign: 'center',
    color: '#64748b',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.6)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    gap: 24,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalWordMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 16,
    alignItems: 'center',
  },
  modalWord: {
    fontSize: 26,
    textTransform: 'capitalize',
  },
  modalDescriptor: {
    fontSize: 15,
    color: '#64748b',
  },
  modalMetaRight: {
    alignItems: 'flex-end',
    gap: 12,
  },
  modalLevelPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: 'rgba(96,165,250,0.2)',
  },
  modalLevelText: {
    fontWeight: '600',
  },
  modalAudioButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(96,165,250,0.15)',
  },
  modalAudioButtonDisabled: {
    opacity: 0.6,
  },
  modalBody: {
    gap: 18,
  },
  modalExamples: {
    gap: 8,
  },
  modalExamplesTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  modalExampleText: {
    fontSize: 14,
    lineHeight: 20,
  },
  modalState: {
    alignItems: 'center',
    gap: 8,
  },
  modalStateText: {
    textAlign: 'center',
  },
  modalEntry: {
    gap: 12,
  },
});
