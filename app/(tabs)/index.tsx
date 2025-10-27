import type { ReactNode } from 'react';
import { Link } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { IconSymbol } from '@/components/ui/icon-symbol';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { DAILY_FOCUS, QUICK_CARDS } from '@/constants/seed-words';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useSavedWords } from '@/hooks/use-saved-words';
import type { SavedVocabularyEntry } from '@/types/vocabulary';
import { formatDateKey, formatDisplayDate } from '@/utils/date';

function calculateStreak(entries: SavedVocabularyEntry[]) {
  if (!entries.length) {
    return 0;
  }

  const daySet = new Set(entries.map((item) => formatDateKey(new Date(item.savedAt))));

  let streak = 0;
  const iterator = new Date();

  while (true) {
    const key = formatDateKey(iterator);
    if (!daySet.has(key)) {
      break;
    }
    streak += 1;
    iterator.setDate(iterator.getDate() - 1);
  }

  return streak;
}

export default function HomeScreen() {
  const { savedWords, groupedByDate } = useSavedWords();
  const colorScheme = useColorScheme();
  const palette = Colors[colorScheme ?? 'light'];
  const isDark = colorScheme === 'dark';

  const todayLabel = formatDisplayDate(new Date());

  const savedToday =
    groupedByDate.find((group) => group.label === todayLabel)?.items.length ?? 0;

  const streak = calculateStreak(savedWords);
  const heroTitleColor = isDark ? '#d1fae5' : '#1b4332';
  const heroDescriptionColor = isDark ? '#9ae6b4' : '#2d6a4f';
  const heroBackground = isDark ? 'rgba(20,49,40,0.85)' : '#d8f3dc';
  const heroButtonBackground = isDark ? 'rgba(56,161,105,0.35)' : '#b7e4c7';
  const heroButtonTextColor = isDark ? '#d1fae5' : '#1b4332';
  const heroIconColor = heroButtonTextColor;

  const statCardColors = {
    background: isDark ? 'rgba(42,53,65,0.85)' : '#f2f8f4',
    border: isDark ? 'rgba(148,163,184,0.25)' : '#b7e4c7',
    label: isDark ? '#9aa8b8' : '#2d6a4f',
    value: isDark ? '#cde9d6' : '#1b4332',
    icon: isDark ? palette.tint : '#1b4332',
  };

  const focusColors = {
    background: isDark ? 'rgba(20,83,93,0.35)' : '#edf6f9',
    word: isDark ? '#9be2d8' : '#006d77',
    meaning: isDark ? '#7dd3fc' : '#0b7285',
    example: isDark ? '#9aa8b8' : '#52796f',
  };

  const quickColors = {
    background: isDark ? 'rgba(134,96,0,0.35)' : '#fefae0',
    word: isDark ? '#fcd34d' : '#d97706',
    meaning: isDark ? '#fbbf24' : '#ca8a04',
    example: isDark ? '#f59e0b' : '#92400e',
  };

  const linkCardBackground = isDark ? 'rgba(37,99,235,0.18)' : '#e7f5ff';
  const sectionTitleColor = isDark ? palette.tint : '#1b4332';

  return (
    <ThemedView style={styles.wrapper}>
      <ScrollView
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}>
        <View style={[styles.heroCard, { backgroundColor: heroBackground }]}>
          <View style={styles.heroText}>
            <ThemedText type="subtitle" style={styles.heroSubtitle}>
              Chào bạn 👋
            </ThemedText>
            <ThemedText type="title" style={[styles.heroTitle, { color: heroTitleColor }]}>
              Tủ từ vựng cá nhân
            </ThemedText>
            <ThemedText style={[styles.heroDescription, { color: heroDescriptionColor }]}>
              Lộ trình học từ vựng dành riêng cho bạn. Tra cứu nhanh, lưu lại những từ hay và ôn
              luyện mỗi ngày bằng tiếng Việt.
            </ThemedText>
          </View>
          <Link href="/(tabs)/explore" asChild>
            <Pressable
              style={({ pressed }) => [
                styles.heroButton,
                { backgroundColor: heroButtonBackground },
                pressed && styles.heroButtonOn,
              ]}>
              <ThemedText style={[styles.heroButtonText, { color: heroButtonTextColor }]}>
                Bắt đầu tra cứu
              </ThemedText>
              <IconSymbol name="chevron.right" size={18} color={heroIconColor} />
            </Pressable>
          </Link>
        </View>

        <View style={styles.statsRow}>
          <StatCard
            icon="calendar"
            label="Chuỗi ngày học"
            value={streak > 0 ? `${streak} ngày` : 'Bắt đầu ngay'}
            backgroundColor={statCardColors.background}
            borderColor={statCardColors.border}
            labelColor={statCardColors.label}
            valueColor={statCardColors.value}
            iconColor={statCardColors.icon}
          />
          <StatCard
            icon="bookmark.fill"
            label="Từ đã lưu"
            value={`${savedWords.length} từ`}
            backgroundColor={statCardColors.background}
            borderColor={statCardColors.border}
            labelColor={statCardColors.label}
            valueColor={statCardColors.value}
            iconColor={statCardColors.icon}
          />
          <StatCard
            icon="bolt.fill"
            label="Hôm nay"
            value={`${savedToday} từ mới`}
            backgroundColor={statCardColors.background}
            borderColor={statCardColors.border}
            labelColor={statCardColors.label}
            valueColor={statCardColors.value}
            iconColor={statCardColors.icon}
          />
        </View>

        <Section title="Tập trung hôm nay" titleColor={sectionTitleColor}>
          <View style={styles.focusGrid}>
            {DAILY_FOCUS.map((item) => (
              <View
                key={item.word}
                style={[styles.focusCard, { backgroundColor: focusColors.background }]}>
                <ThemedText type="subtitle" style={[styles.focusWord, { color: focusColors.word }]}>
                  {item.word}
                </ThemedText>
                <ThemedText style={[styles.focusMeaning, { color: focusColors.meaning }]}>
                  {item.meaning}
                </ThemedText>
                <ThemedText style={[styles.focusExample, { color: focusColors.example }]}>
                  {item.example}
                </ThemedText>
              </View>
            ))}
          </View>
        </Section>

        <Section title="Học nhanh 5 phút" titleColor={sectionTitleColor}>
          <View style={styles.quickList}>
            {QUICK_CARDS.map((item) => (
              <View
                key={item.word}
                style={[styles.quickCard, { backgroundColor: quickColors.background }]}>
                <ThemedText type="subtitle" style={[styles.quickWord, { color: quickColors.word }]}>
                  {item.word}
                </ThemedText>
                <ThemedText style={[styles.quickMeaning, { color: quickColors.meaning }]}>
                  {item.meaning}
                </ThemedText>
                <ThemedText style={[styles.quickExample, { color: quickColors.example }]}>
                  {item.example}
                </ThemedText>
              </View>
            ))}
          </View>
        </Section>

        <Section title="Gợi ý tiếp theo" titleColor={sectionTitleColor}>
          <Link href="/(tabs)/saved" asChild>
            <Pressable
              style={({ pressed }) => [
                styles.linkCard,
                { backgroundColor: linkCardBackground },
                pressed && { opacity: 0.8 },
              ]}>
              <View style={styles.linkText}>
                <ThemedText type="subtitle">Xem lại từ đã lưu</ThemedText>
                <ThemedText>
                  Sắp xếp theo ngày, đánh dấu những từ bạn muốn ôn lại nhiều hơn.
                </ThemedText>
              </View>
              <IconSymbol name="bookmark.fill" color={statCardColors.icon} size={26} />
            </Pressable>
          </Link>
        </Section>
      </ScrollView>
    </ThemedView>
  );
}

function StatCard({
  icon,
  label,
  value,
  backgroundColor,
  borderColor,
  labelColor,
  valueColor,
  iconColor,
}: {
  icon: 'calendar' | 'bookmark.fill' | 'bolt.fill';
  label: string;
  value: string;
  backgroundColor: string;
  borderColor: string;
  labelColor: string;
  valueColor: string;
  iconColor: string;
}) {
  return (
    <View style={[styles.statCard, { backgroundColor, borderColor }]}>
      <IconSymbol name={icon} size={22} color={iconColor} />
      <ThemedText style={[styles.statLabel, { color: labelColor }]}>{label}</ThemedText>
      <ThemedText type="subtitle" style={[styles.statValue, { color: valueColor }]}>
        {value}
      </ThemedText>
    </View>
  );
}

function Section({
  title,
  children,
  titleColor,
}: {
  title: string;
  children: ReactNode;
  titleColor: string;
}) {
  return (
    <View style={styles.section}>
      <ThemedText type="subtitle" style={[styles.sectionTitle, { color: titleColor }]}>
        {title}
      </ThemedText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
  },
  contentContainer: {
    padding: 24,
    gap: 24,
  },
  heroCard: {
    borderRadius: 24,
    padding: 24,
    gap: 18,
  },
  heroText: {
    gap: 6,
  },
  heroSubtitle: {
    fontSize: 18,
  },
  heroTitle: {
    fontSize: 28,
    lineHeight: 32,
  },
  heroDescription: {
    fontSize: 16,
    lineHeight: 22,
  },
  heroButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 10,
    gap: 8,
  },
  heroButtonOn: {
    opacity: 0.85,
  },
  heroButtonText: {
    fontWeight: '600',
  },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statCard: {
    flex: 1,
    minWidth: 120,
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    gap: 6,
  },
  statLabel: {
    fontSize: 14,
  },
  statValue: {
    fontWeight: '600',
  },
  section: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 22,
  },
  focusGrid: {
    gap: 12,
  },
  focusCard: {
    padding: 18,
    borderRadius: 18,
    gap: 6,
  },
  focusWord: {
    textTransform: 'capitalize',
  },
  focusMeaning: {
    fontSize: 16,
  },
  focusExample: {
    fontStyle: 'italic',
  },
  quickList: {
    gap: 14,
  },
  quickCard: {
    padding: 16,
    borderRadius: 16,
    gap: 4,
  },
  quickWord: {
    fontWeight: '600',
  },
  quickMeaning: {
    fontSize: 16,
  },
  quickExample: {
    fontStyle: 'italic',
  },
  linkCard: {
    borderRadius: 20,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  linkText: {
    flex: 1,
    gap: 6,
  },
});
