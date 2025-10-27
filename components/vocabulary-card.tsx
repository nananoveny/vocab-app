import { memo, useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';

import { Colors } from '@/constants/theme';
import { ThemedText } from '@/components/themed-text';
import type { VocabularyEntry } from '@/types/vocabulary';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useColorScheme } from '@/hooks/use-color-scheme';

type VocabularyCardProps = {
  entry: VocabularyEntry;
  onPress?: () => void;
  onActionPress?: () => void;
  actionLabel?: string;
  showAction?: boolean;
  isSaved?: boolean;
};

const MAX_DEFINITIONS = 2;

export const VocabularyCard = memo(function VocabularyCard({
  entry,
  onPress,
  onActionPress,
  actionLabel = 'Xem chi tiết',
  showAction = false,
  isSaved,
}: VocabularyCardProps) {
  const colorScheme = useColorScheme();
  const palette = Colors[colorScheme ?? 'light'];
  const cardBackground = colorScheme === 'dark' ? 'rgba(26,28,30,0.96)' : 'rgba(255,255,255,0.96)';
  const tagBackground = colorScheme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)';
  const mutedText = colorScheme === 'dark' ? '#94a3b8' : '#5b7083';
  const translationLabelColor = colorScheme === 'dark' ? '#cbd5f5' : '#0f172a';
  const translationValueColor = colorScheme === 'dark' ? '#e2e8f0' : '#0b1120';

  const firstGroup = entry.meanings[0];
  const topDefinitions = firstGroup?.definitions.slice(0, MAX_DEFINITIONS) ?? [];
  const vietnameseSummary = useMemo(() => {
    for (const meaning of entry.meanings) {
      for (const definition of meaning.definitions) {
        if (definition.translationVi) {
          return definition.translationVi;
        }
      }
    }
    return undefined;
  }, [entry.meanings]);

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.container,
        { borderColor: palette.icon, backgroundColor: cardBackground },
        pressed && { opacity: 0.95, transform: [{ scale: 0.99 }] },
      ]}>
      <View style={styles.header}>
        <ThemedText type="subtitle" style={styles.word}>
          {entry.word}
        </ThemedText>
        <View style={[styles.tag, { backgroundColor: tagBackground }]}>
          <IconSymbol
            name={isSaved ? 'bookmark.fill' : 'bookmark'}
            size={18}
            color={isSaved ? palette.tint : palette.icon}
          />
        </View>
      </View>
      {entry.imageUrl ? (
        <Image source={{ uri: entry.imageUrl }} style={styles.image} contentFit="cover" />
      ) : null}
      {entry.phonetic ? (
        <ThemedText style={[styles.phonetic, { color: mutedText }]}>/{entry.phonetic}/</ThemedText>
      ) : null}
      <View style={styles.body}>
        {vietnameseSummary ? (
          <View style={styles.translationContainer}>
            <ThemedText style={[styles.translationLabel, { color: translationLabelColor }]}>Nghĩa tiếng Việt:</ThemedText>
            <ThemedText style={[styles.translationValue, { color: translationValueColor }]}>
              {vietnameseSummary}
            </ThemedText>
          </View>
        ) : null}
        {firstGroup ? (
          <ThemedText style={[styles.partOfSpeech, { color: mutedText }]}>
            {firstGroup.partOfSpeech}
          </ThemedText>
        ) : null}
        {topDefinitions.map((item, index) => (
          <View key={item.definition} style={styles.definitionBlock}>
            <ThemedText style={styles.definition}>
              {index + 1}. {item.definition}
            </ThemedText>
          </View>
        ))}
        {showAction ? (
          <Pressable
            onPress={onActionPress}
            style={({ pressed }) => [
              styles.actionButton,
              {
                backgroundColor: pressed ? palette.tint : `${palette.tint}15`,
                borderColor: palette.tint,
              },
            ]}>
            <ThemedText style={[styles.actionText, { color: palette.tint }]}>
              {actionLabel}
            </ThemedText>
          </Pressable>
        ) : null}
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    gap: 8,
  },
  image: {
    width: '100%',
    height: 140,
    borderRadius: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  word: {
    textTransform: 'capitalize',
  },
  tag: {
    padding: 6,
    borderRadius: 999,
  },
  phonetic: {
    fontStyle: 'italic',
  },
  body: {
    gap: 6,
  },
  translationContainer: {
    gap: 4,
  },
  translationLabel: {
    fontSize: 13,
    color: '#0f172a',
    fontWeight: '600',
  },
  translationValue: {
    fontSize: 15,
    lineHeight: 22,
  },
  partOfSpeech: {
    fontWeight: '600',
    textTransform: 'uppercase',
    fontSize: 12,
  },
  definitionBlock: {
    gap: 4,
  },
  definition: {
    fontSize: 15,
    lineHeight: 22,
  },
  definitionTranslation: {
    fontStyle: 'italic',
    fontSize: 14,
  },
  definitionExample: {
    fontSize: 13,
  },
  definitionExampleTranslation: {
    fontSize: 12,
    fontStyle: 'italic',
  },
  actionButton: {
    marginTop: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionText: {
    fontWeight: '600',
  },
});
