import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { IconSymbol } from '@/components/ui/icon-symbol';
import type { OxfordWord } from '@/types/oxford';

type OxfordWordCardProps = {
  word: OxfordWord;
  learnt: boolean;
  favourite: boolean;
  onPress: () => void;
  onToggleLearned: () => void;
  onToggleFavourite: () => void;
};

export const OxfordWordCard = memo(function OxfordWordCard({
  word,
  learnt,
  favourite,
  onPress,
  onToggleFavourite,
  onToggleLearned,
}: OxfordWordCardProps) {
  const colorScheme = useColorScheme();
  const palette = Colors[colorScheme ?? 'light'];
  const isDark = colorScheme === 'dark';
  const background = isDark ? 'rgba(17,24,39,0.9)' : '#ffffff';
  const border = isDark ? 'rgba(148,163,184,0.3)' : '#d8dee4';
  const descriptorColor = isDark ? '#a5b4fc' : '#4c1d95';
  const levelBackground = isDark ? 'rgba(59,130,246,0.15)' : '#dbeafe';
  const levelColor = isDark ? '#bfdbff' : '#1d4ed8';
  const badgeBackground = isDark ? 'rgba(16,185,129,0.1)' : '#dcfce7';
  const badgeColor = isDark ? '#bbf7d0' : '#047857';
  const favouriteColor = favourite ? (isDark ? '#f9a8d4' : '#db2777') : palette.icon;
  const learnedColor = learnt ? (isDark ? '#a7f3d0' : '#047857') : palette.icon;
  const examples = word.examples?.slice(0, 2) ?? [];
  const exampleColor = isDark ? '#cbd5f5' : '#475569';

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.container,
        {
          backgroundColor: background,
          borderColor: border,
        },
        pressed && { opacity: 0.9, transform: [{ translateY: 1 }] },
      ]}>
      <View style={styles.content}>
        <View style={styles.headerRow}>
          <View style={styles.titleGroup}>
            <ThemedText type="subtitle" style={styles.headword}>
              {word.headword}
            </ThemedText>
            <View style={[styles.levelTag, { backgroundColor: levelBackground }]}>
              <ThemedText style={[styles.levelText, { color: levelColor }]}>{word.level}</ThemedText>
            </View>
          </View>
          <View style={styles.actions}>
            <Pressable
              onPress={onToggleFavourite}
              hitSlop={12}
              style={({ pressed }) => [styles.iconButton, pressed && { opacity: 0.7 }]}>
              <IconSymbol
                name={favourite ? 'heart.fill' : 'heart'}
                color={favouriteColor}
                size={22}
              />
            </Pressable>
            <Pressable
              onPress={onToggleLearned}
              hitSlop={12}
              style={({ pressed }) => [styles.iconButton, pressed && { opacity: 0.7 }]}>
              <IconSymbol
                name={learnt ? 'checkmark.circle.fill' : 'circle'}
                color={learnt ? learnedColor : palette.icon}
                size={22}
              />
            </Pressable>
          </View>
        </View>

        <ThemedText style={[styles.descriptor, { color: descriptorColor }]}>
          {word.descriptor}
        </ThemedText>

        <View style={[styles.badge, { backgroundColor: badgeBackground }]}>
          <IconSymbol name="sparkles" size={16} color={badgeColor} />
          <ThemedText style={[styles.badgeText, { color: badgeColor }]}>
            Ở mức {word.level} bỏ túi
          </ThemedText>
        </View>

        {examples.length ? (
          <View style={styles.exampleBox}>
            {examples.map((example, index) => (
              <ThemedText key={index} style={[styles.exampleText, { color: exampleColor }]}>
                • {example}
              </ThemedText>
            ))}
          </View>
        ) : null}
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 16,
  },
  image: {
    height: 160,
    width: '100%',
  },
  content: {
    padding: 16,
    gap: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  titleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headword: {
    fontSize: 22,
    textTransform: 'capitalize',
  },
  levelTag: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  levelText: {
    fontWeight: '700',
    letterSpacing: 1,
  },
  descriptor: {
    fontSize: 15,
    lineHeight: 22,
  },
  exampleBox: {
    gap: 6,
  },
  exampleText: {
    fontSize: 14,
    lineHeight: 20,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  badgeText: {
    fontSize: 13,
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconButton: {
    padding: 4,
  },
});
