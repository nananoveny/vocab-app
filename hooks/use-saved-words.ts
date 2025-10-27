import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { DeviceEventEmitter } from 'react-native';

import type { SavedVocabularyEntry, VocabularyEntry } from '@/types/vocabulary';
import { formatDateKey, formatDisplayDate } from '@/utils/date';
import { USER_BACKUP_IMPORTED_EVENT } from '@/constants/events';
import { SAVED_WORDS_STORAGE_KEY } from '@/constants/storage';

function normalize(word: string) {
  return word.trim().toLowerCase();
}

export function useSavedWords() {
  const [savedWords, setSavedWords] = useState<SavedVocabularyEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const loadSavedWords = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(SAVED_WORDS_STORAGE_KEY);
      if (!raw) {
        setSavedWords([]);
        return;
      }
      const parsed = JSON.parse(raw) as SavedVocabularyEntry[];
      parsed.sort((a, b) => b.savedAt - a.savedAt);
      setSavedWords(parsed);
    } catch (error) {
      console.warn('Không thể tải danh sách từ đã lưu', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSavedWords();
  }, [loadSavedWords]);

  useEffect(() => {
    const subscription = DeviceEventEmitter.addListener(
      USER_BACKUP_IMPORTED_EVENT,
      loadSavedWords,
    );
    return () => {
      subscription.remove();
    };
  }, [loadSavedWords]);

  const persist = useCallback(async (data: SavedVocabularyEntry[]) => {
    setSavedWords(data);
    try {
      await AsyncStorage.setItem(SAVED_WORDS_STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.warn('Không thể lưu dữ liệu từ vựng', error);
    }
  }, []);

  const saveWord = useCallback(
    async (entry: VocabularyEntry) => {
      const key = normalize(entry.word);
      const exists = savedWords.some((item) => normalize(item.word) === key);
      if (exists) {
        return;
      }
      const next: SavedVocabularyEntry[] = [
        { ...entry, savedAt: Date.now() },
        ...savedWords,
      ];
      await persist(next);
    },
    [persist, savedWords],
  );

  const removeWord = useCallback(
    async (word: string) => {
      const key = normalize(word);
      const next = savedWords.filter((item) => normalize(item.word) !== key);
      await persist(next);
    },
    [persist, savedWords],
  );

  const isSaved = useCallback(
    (word: string) => {
      const key = normalize(word);
      return savedWords.some((item) => normalize(item.word) === key);
    },
    [savedWords],
  );

  const groupedByDate = useMemo(() => {
    const groups = new Map<
      string,
      {
        label: string;
        items: SavedVocabularyEntry[];
      }
    >();
    savedWords.forEach((item) => {
      const date = new Date(item.savedAt);
      const key = formatDateKey(date);
      const label = formatDisplayDate(date);
      const current = groups.get(key);
      if (current) {
        current.items.push(item);
      } else {
        groups.set(key, { label, items: [item] });
      }
    });
    return Array.from(groups.values());
  }, [savedWords]);

  return {
    savedWords,
    loading,
    saveWord,
    removeWord,
    isSaved,
    refresh: loadSavedWords,
    groupedByDate,
  };
}
