import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { DeviceEventEmitter } from 'react-native';

import type { OxfordLevel, OxfordProgressState, OxfordWord } from '@/types/oxford';
import { USER_BACKUP_IMPORTED_EVENT } from '@/constants/events';
import { OXFORD_PROGRESS_STORAGE_KEY } from '@/constants/storage';

const EMPTY_STATE: OxfordProgressState = {
  learned: [],
  favourites: [],
};

function normalize(word: string) {
  return word.trim().toLowerCase();
}

function toSet(items: string[]) {
  return new Set(items.map(normalize));
}

export function useOxfordProgress(words: OxfordWord[]) {
  const [state, setState] = useState<OxfordProgressState>(EMPTY_STATE);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(OXFORD_PROGRESS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as OxfordProgressState;
        setState({
          learned: Array.isArray(parsed.learned) ? parsed.learned : [],
          favourites: Array.isArray(parsed.favourites) ? parsed.favourites : [],
        });
      } else {
        setState(EMPTY_STATE);
      }
    } catch (error) {
      console.warn('Không thể tải tiến độ Oxford 3000', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const subscription = DeviceEventEmitter.addListener(
      USER_BACKUP_IMPORTED_EVENT,
      load,
    );
    return () => {
      subscription.remove();
    };
  }, [load]);

  const learnedSet = useMemo(() => toSet(state.learned), [state.learned]);
  const favouriteSet = useMemo(() => toSet(state.favourites), [state.favourites]);

  const persist = useCallback(async (next: OxfordProgressState) => {
    setState(next);
    try {
      await AsyncStorage.setItem(OXFORD_PROGRESS_STORAGE_KEY, JSON.stringify(next));
    } catch (error) {
      console.warn('Không thể lưu tiến độ Oxford 3000', error);
    }
  }, []);

  const toggleLearned = useCallback(
    async (headword: string) => {
      const key = normalize(headword);
      const current = new Set(state.learned.map(normalize));
      if (current.has(key)) {
        const filtered = state.learned.filter((item) => normalize(item) !== key);
        await persist({ ...state, learned: filtered });
      } else {
        await persist({
          ...state,
          learned: [headword, ...state.learned],
        });
      }
    },
    [persist, state],
  );

  const toggleFavourite = useCallback(
    async (headword: string) => {
      const key = normalize(headword);
      const current = new Set(state.favourites.map(normalize));
      if (current.has(key)) {
        const filtered = state.favourites.filter((item) => normalize(item) !== key);
        await persist({ ...state, favourites: filtered });
      } else {
        await persist({
          ...state,
          favourites: [headword, ...state.favourites],
        });
      }
    },
    [persist, state],
  );

  const stats = useMemo(() => {
    const total = words.length;
    const learned = words.filter((word) => learnedSet.has(normalize(word.headword))).length;
    const groupedByLevel = words.reduce<Record<OxfordLevel, number>>((acc, item) => {
      acc[item.level] = (acc[item.level] ?? 0) + 1;
      return acc;
    }, {} as Record<OxfordLevel, number>);
    const learnedByLevel = words.reduce<Record<OxfordLevel, number>>((acc, item) => {
      if (learnedSet.has(normalize(item.headword))) {
        acc[item.level] = (acc[item.level] ?? 0) + 1;
      }
      return acc;
    }, {} as Record<OxfordLevel, number>);
    return {
      total,
      learned,
      groupedByLevel,
      learnedByLevel,
      favourites: favouriteSet.size,
    };
  }, [favouriteSet.size, learnedSet, words]);

  const learnedList = useMemo(() => [...state.learned], [state.learned]);
  const favouriteList = useMemo(() => [...state.favourites], [state.favourites]);

  return {
    loading,
    learnedWords: learnedSet,
    favourites: favouriteSet,
    learnedList,
    favouriteList,
    toggleLearned,
    toggleFavourite,
    isLearned: (word: string) => learnedSet.has(normalize(word)),
    isFavourite: (word: string) => favouriteSet.has(normalize(word)),
    stats,
    refresh: load,
  };
}
