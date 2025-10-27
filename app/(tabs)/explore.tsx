import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { Image } from 'expo-image';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useSavedWords } from '@/hooks/use-saved-words';
import { lookupWord } from '@/services/dictionary';
import type { VocabularyEntry } from '@/types/vocabulary';

const QUICK_SUGGESTIONS = ['resilience', 'immerse', 'chunk', 'articulate', 'breakthrough'];

export default function SearchScreen() {
  const colorScheme = useColorScheme();
  const palette = Colors[colorScheme ?? 'light'];
  const isDark = colorScheme === 'dark';
  const cardBackground = isDark ? 'rgba(28,37,44,0.95)' : '#ffffff';
  const searchBackground = isDark ? 'rgba(35,45,52,0.92)' : '#ffffff';
  const chipBackground = isDark ? 'rgba(20,83,65,0.3)' : '#f4fffb';
  const savedBackground = isDark ? 'rgba(20,83,65,0.25)' : '#edf6f9';
  const subtitleColor = isDark ? '#a7b7c8' : '#556987';
  const mutedText = isDark ? '#94a3b8' : '#5b7083';
  const accentText = isDark ? palette.tint : '#2d6a4f';
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<VocabularyEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const { saveWord, removeWord, isSaved } = useSavedWords();

  const handleSearch = useCallback(
    async (keyword?: string) => {
      const term = (keyword ?? query).trim();
      if (!term) {
        return;
      }
      Keyboard.dismiss();
      setLoading(true);
      setErrorMessage(null);
      setHasSearched(true);
      try {
        const data = await lookupWord(term);
        setResults(data);
        if (!data.length) {
          setErrorMessage('Không tìm thấy từ bạn cần. Thử biến thể khác nhé!');
        }
      } catch (error) {
        console.error(error);
        setErrorMessage('Có lỗi khi truy cập dữ liệu. Kiểm tra kết nối và thử lại.');
        setResults([]);
      } finally {
        setLoading(false);
      }
    },
    [query],
  );

  const toggleSave = useCallback(
    async (entry: VocabularyEntry) => {
      if (isSaved(entry.word)) {
        await removeWord(entry.word);
      } else {
        await saveWord(entry);
      }
    },
    [isSaved, removeWord, saveWord],
  );

  return (
    <ThemedView style={styles.wrapper}>
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <ThemedText type="title">Tra cứu từ vựng</ThemedText>
          <ThemedText style={[styles.subtitle, { color: subtitleColor }]}>
            Gõ từ tiếng Anh để xem nghĩa, ví dụ và lưu lại vào bộ sưu tập cá nhân.
          </ThemedText>
        </View>

        <View
          style={[
            styles.searchBox,
            { borderColor: palette.icon, backgroundColor: searchBackground },
          ]}>
          <IconSymbol name="magnifyingglass" color={palette.icon} size={20} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Ví dụ: resilience, breakthrough, articulate..."
            placeholderTextColor={isDark ? '#6b7280' : '#9AA0A6'}
            autoCapitalize="none"
            autoCorrect={false}
            style={styles.input}
            onSubmitEditing={() => handleSearch()}
            returnKeyType="search"
          />
          <Pressable
            onPress={() => handleSearch()}
            style={({ pressed }) => [styles.searchButton, pressed && { opacity: 0.8 }]}>
            <ThemedText style={styles.searchButtonText}>Tìm</ThemedText>
          </Pressable>
        </View>

        <View style={styles.suggestionContainer}>
          <ThemedText style={[styles.suggestionLabel, { color: accentText }]}>
            Gợi ý nhanh:
          </ThemedText>
          <View style={styles.suggestionRow}>
            {QUICK_SUGGESTIONS.map((item) => (
              <Pressable
                key={item}
                onPress={() => {
                  setQuery(item);
                  handleSearch(item);
                }}
                style={({ pressed }) => [
                  styles.suggestionChip,
                  { borderColor: palette.tint, backgroundColor: chipBackground },
                  pressed && { opacity: 0.75 },
                ]}>
                <ThemedText style={[styles.suggestionText, { color: palette.tint }]}>
                  {item}
                </ThemedText>
              </Pressable>
            ))}
          </View>
        </View>

        {loading ? (
          <View style={styles.stateWrapper}>
            <ActivityIndicator size="large" color={palette.tint} />
            <ThemedText style={[styles.stateText, { color: mutedText }]}>
              Đang tìm kiếm...
            </ThemedText>
          </View>
        ) : null}

        {!loading && errorMessage ? (
          <View style={styles.stateWrapper}>
            <ThemedText style={[styles.stateText, { color: mutedText }]}>{errorMessage}</ThemedText>
          </View>
        ) : null}

        {!loading && !results.length && hasSearched ? null : (
          <View style={styles.results}>
            {results.map((entry, index) => (
              <ResultCard
                key={`${entry.word}-${index}`}
                entry={entry}
                onToggleSave={() => toggleSave(entry)}
                saved={isSaved(entry.word)}
                palette={palette}
                cardBackground={cardBackground}
                savedBackground={savedBackground}
                mutedText={mutedText}
                accentText={accentText}
              />
            ))}
          </View>
        )}
      </ScrollView>
    </ThemedView>
  );
}

function ResultCard({
  entry,
  onToggleSave,
  saved,
  palette,
  cardBackground,
  savedBackground,
  mutedText,
  accentText,
}: {
  entry: VocabularyEntry;
  onToggleSave: () => void;
  saved: boolean;
  palette: (typeof Colors)[keyof typeof Colors];
  cardBackground: string;
  savedBackground: string;
  mutedText: string;
  accentText: string;
}) {
  return (
    <View
      style={[
        styles.resultCard,
        {
          borderColor: palette.icon,
          backgroundColor: cardBackground,
        },
      ]}>
      {entry.imageUrl ? (
        <Image source={{ uri: entry.imageUrl }} style={styles.resultImage} contentFit="cover" />
      ) : null}
      <View style={styles.resultHeader}>
        <View style={{ flex: 1, gap: 4 }}>
          <ThemedText type="subtitle" style={styles.resultWord}>
            {entry.word}
          </ThemedText>
          {entry.phonetic ? (
            <ThemedText style={[styles.resultPhonetic, { color: mutedText }]}>
              /{entry.phonetic}/
            </ThemedText>
          ) : null}
        </View>
        <Pressable
          onPress={onToggleSave}
          style={({ pressed }) => [
            styles.saveButton,
            { backgroundColor: savedBackground },
            pressed && { opacity: 0.7 },
          ]}>
          <IconSymbol
            name={saved ? 'bookmark.fill' : 'bookmark'}
            color={saved ? palette.tint : palette.icon}
            size={20}
          />
          <ThemedText style={[styles.saveText, { color: saved ? palette.tint : palette.icon }]}>
            {saved ? 'Đã lưu' : 'Lưu từ'}
          </ThemedText>
        </Pressable>
      </View>

      <View style={styles.meanings}>
        {entry.meanings.map((meaning) => (
          <View key={`${entry.word}-${meaning.partOfSpeech}`} style={styles.meaningBlock}>
            <ThemedText style={[styles.partOfSpeech, { color: accentText }]}>
              {meaning.partOfSpeech}
            </ThemedText>
            {meaning.definitions.map((def, index) => (
              <View key={`${def.definition}-${index}`} style={styles.definitionRow}>
                <ThemedText style={styles.definitionIndex}>{index + 1}.</ThemedText>
                <View style={styles.definitionContent}>
                  <ThemedText style={styles.definitionText}>{def.definition}</ThemedText>
                  {def.translationVi ? (
                    <ThemedText
                      style={[styles.definitionTranslation, { color: accentText }]}>
                      ⇒ {def.translationVi}
                    </ThemedText>
                  ) : null}
                  {def.example ? (
                    <ThemedText style={[styles.definitionExample, { color: mutedText }]}>
                      Ví dụ: {def.example}
                    </ThemedText>
                  ) : null}
                  {def.exampleVi ? (
                    <ThemedText
                      style={[styles.definitionExampleTranslation, { color: mutedText }]}>
                      (vi): {def.exampleVi}
                    </ThemedText>
                  ) : null}
                  {def.synonyms?.length ? (
                    <ThemedText style={[styles.definitionSynonym, { color: accentText }]}>
                      Đồng nghĩa: {def.synonyms.join(', ')}
                    </ThemedText>
                  ) : null}
                  {def.antonyms?.length ? (
                    <ThemedText style={[styles.definitionSynonym, { color: accentText }]}>
                      Trái nghĩa: {def.antonyms.join(', ')}
                    </ThemedText>
                  ) : null}
                </View>
              </View>
            ))}
          </View>
        ))}
      </View>

      {entry.sourceUrls?.length ? (
        <View style={styles.sourceContainer}>
          <IconSymbol name="link" size={16} color={palette.icon} />
          <ThemedText style={[styles.sourceText, { color: mutedText }]}>
            Nguồn: {entry.sourceUrls.join(', ')}
          </ThemedText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
  },
  container: {
    padding: 24,
    gap: 20,
  },
  header: {
    gap: 8,
  },
  subtitle: {
    lineHeight: 22,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  input: {
    flex: 1,
    fontSize: 16,
  },
  searchButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: '#d8f3dc',
  },
  searchButtonText: {
    fontWeight: '600',
    color: '#1b4332',
  },
  suggestionContainer: {
    gap: 8,
  },
  suggestionLabel: {
    fontSize: 16,
  },
  suggestionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  suggestionChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  suggestionText: {
    fontWeight: '600',
  },
  stateWrapper: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 24,
  },
  stateText: {
  },
  results: {
    gap: 16,
  },
  resultCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 20,
    gap: 16,
  },
  resultImage: {
    width: '100%',
    height: 160,
    borderRadius: 14,
  },
  resultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  resultWord: {
    textTransform: 'capitalize',
  },
  resultPhonetic: {
    fontStyle: 'italic',
  },
  saveButton: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  saveText: {
    fontWeight: '600',
  },
  meanings: {
    gap: 16,
  },
  meaningBlock: {
    gap: 8,
  },
  partOfSpeech: {
    textTransform: 'uppercase',
    fontSize: 12,
    letterSpacing: 1,
    fontWeight: '600',
  },
  definitionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  definitionIndex: {
    fontWeight: '600',
    color: '#1b4332',
  },
  definitionContent: {
    flex: 1,
    gap: 6,
  },
  definitionText: {
    fontSize: 16,
    lineHeight: 22,
  },
  definitionTranslation: {
    fontSize: 15,
    lineHeight: 21,
    fontStyle: 'italic',
  },
  definitionExample: {
    fontStyle: 'italic',
  },
  definitionExampleTranslation: {
    fontSize: 13,
    fontStyle: 'italic',
  },
  definitionSynonym: {
    fontSize: 13,
  },
  sourceContainer: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
  },
  sourceText: {
    fontSize: 12,
  },
});
