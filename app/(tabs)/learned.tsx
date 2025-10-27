import { useMemo } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';

import rawOxfordWords from '@/data/oxford-3000.json';
import { VocabularyCard } from '@/components/vocabulary-card';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useOxfordProgress } from '@/hooks/use-oxford-progress';
import { createVocabularyEntryFromOxford, getOxfordWord } from '@/services/dictionary';
import type { OxfordWord } from '@/types/oxford';

const OXFORD_WORDS = rawOxfordWords as OxfordWord[];

export default function LearnedScreen() {
  const colorScheme = useColorScheme();
  const palette = Colors[colorScheme ?? 'light'];
  const isDark = colorScheme === 'dark';

  const {
    loading,
    learnedList,
    toggleLearned,
    stats,
  } = useOxfordProgress(OXFORD_WORDS);

  const learnedEntries = useMemo(() => {
    return learnedList
      .map((word) => {
        const oxfordWord = getOxfordWord(word);
        if (!oxfordWord) return null;
        return {
          oxford: oxfordWord,
          entry: createVocabularyEntryFromOxford(oxfordWord),
        };
      })
      .filter((item): item is { oxford: OxfordWord; entry: ReturnType<typeof createVocabularyEntryFromOxford> } => item !== null);
  }, [learnedList]);

  return (
    <ThemedView style={styles.wrapper}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <ThemedText type="title">Từ đã học</ThemedText>
          <ThemedText style={[styles.subtitle, { color: isDark ? '#9aa8b8' : '#556987' }]}>
            Bạn đã hoàn thành {stats.learned}/{stats.total} từ trong Oxford 3000™.
          </ThemedText>
        </View>

        {loading ? (
          <View style={styles.stateWrapper}>
            <ActivityIndicator size="large" color={palette.tint} />
            <ThemedText style={[styles.stateText, { color: isDark ? '#9aa8b8' : '#5b7083' }]}>
              Đang tải danh sách từ đã học...
            </ThemedText>
          </View>
        ) : null}

        {!loading && !learnedEntries.length ? (
          <View
            style={[styles.emptyState, {
              backgroundColor: isDark ? 'rgba(24,36,44,0.9)' : '#f5fbff',
              borderColor: isDark ? 'rgba(148,163,184,0.3)' : '#c8d9e6',
            }]}
          >
            <IconSymbol name="sparkles" size={32} color={palette.icon} />
            <ThemedText type="subtitle">Chưa có từ nào</ThemedText>
            <ThemedText style={[styles.stateText, { color: isDark ? '#9aa8b8' : '#5b7083' }]}>
              Đánh dấu từ trong tab Oxford để theo dõi những gì bạn đã học.
            </ThemedText>
          </View>
        ) : null}

        <View style={styles.list}>
          {learnedEntries.map(({ entry }, index) => (
            <VocabularyCard
              key={`${entry.word}-${index}`}
              entry={entry}
              showAction
              actionLabel="Đánh dấu chưa học"
              onActionPress={() => toggleLearned(entry.word)}
            />
          ))}
        </View>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
  },
  container: {
    padding: 24,
    gap: 24,
  },
  header: {
    gap: 8,
  },
  subtitle: {
    lineHeight: 22,
  },
  stateWrapper: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 24,
  },
  stateText: {
    textAlign: 'center',
  },
  emptyState: {
    padding: 32,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    gap: 12,
  },
  list: {
    gap: 16,
  },
});
