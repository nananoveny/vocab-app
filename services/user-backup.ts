import AsyncStorage from '@react-native-async-storage/async-storage';
import { DeviceEventEmitter } from 'react-native';

import { USER_BACKUP_IMPORTED_EVENT } from '@/constants/events';
import {
  OXFORD_PROGRESS_STORAGE_KEY,
  SAVED_WORDS_STORAGE_KEY,
} from '@/constants/storage';
import type { OxfordProgressState } from '@/types/oxford';
import type { SavedVocabularyEntry } from '@/types/vocabulary';

const BACKUP_VERSION = 1;

export type UserBackupPayload = {
  version: number;
  exportedAt: string;
  savedWords: SavedVocabularyEntry[];
  oxfordProgress: OxfordProgressState;
};

export type OxfordListType = 'learned' | 'favourites';

export type OxfordListExportPayload = {
  version: number;
  exportedAt: string;
  type: OxfordListType;
  total: number;
  items: string[];
};

function sanitizeSavedWords(value: unknown): SavedVocabularyEntry[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const result: SavedVocabularyEntry[] = [];

  value.forEach((item) => {
    if (!item || typeof item !== 'object') {
      return;
    }
    const candidate = item as Record<string, unknown>;
    const word = candidate.word;
    const savedAt = candidate.savedAt;

    if (typeof word !== 'string' || typeof savedAt !== 'number') {
      return;
    }

    const entry: SavedVocabularyEntry = {
      word,
      savedAt,
      phonetic: typeof candidate.phonetic === 'string' ? candidate.phonetic : undefined,
      audioUrl: typeof candidate.audioUrl === 'string' ? candidate.audioUrl : undefined,
      meanings: Array.isArray(candidate.meanings) ? (candidate.meanings as any) : [],
      sourceUrls: Array.isArray(candidate.sourceUrls)
        ? (candidate.sourceUrls as string[])
        : undefined,
      note: typeof candidate.note === 'string' ? candidate.note : undefined,
      imageUrl: typeof candidate.imageUrl === 'string' ? candidate.imageUrl : undefined,
    };

    result.push(entry);
  });

  return result.sort((a, b) => b.savedAt - a.savedAt);
}

function sanitizeOxfordProgress(value: unknown): OxfordProgressState {
  const fallback: OxfordProgressState = {
    learned: [],
    favourites: [],
  };

  if (!value || typeof value !== 'object') {
    return fallback;
  }

  const candidate = value as Record<string, unknown>;

  const learned = Array.isArray(candidate.learned)
    ? candidate.learned.filter((item): item is string => typeof item === 'string')
    : [];

  const favourites = Array.isArray(candidate.favourites)
    ? candidate.favourites.filter((item): item is string => typeof item === 'string')
    : [];

  return {
    learned,
    favourites,
  };
}

export async function buildUserBackup(): Promise<UserBackupPayload> {
  const [savedWordsRaw, oxfordProgressRaw] = await Promise.all([
    AsyncStorage.getItem(SAVED_WORDS_STORAGE_KEY),
    AsyncStorage.getItem(OXFORD_PROGRESS_STORAGE_KEY),
  ]);

  const savedWords = savedWordsRaw
    ? sanitizeSavedWords(JSON.parse(savedWordsRaw) as unknown)
    : [];
  const oxfordProgress = oxfordProgressRaw
    ? sanitizeOxfordProgress(JSON.parse(oxfordProgressRaw) as unknown)
    : { learned: [], favourites: [] };

  return {
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    savedWords,
    oxfordProgress,
  };
}

export function parseUserBackup(contents: string): UserBackupPayload {
  let parsed: unknown;

  try {
    parsed = JSON.parse(contents);
  } catch (error) {
    throw new Error('File không phải là JSON hợp lệ.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Dữ liệu sao lưu không hợp lệ.');
  }

  const payload = parsed as Record<string, unknown>;
  const version = Number(payload.version);

  if (!Number.isFinite(version) || version !== BACKUP_VERSION) {
    throw new Error('Phiên bản dữ liệu sao lưu không được hỗ trợ.');
  }

  const savedWords = sanitizeSavedWords(payload.savedWords);
  const oxfordProgress = sanitizeOxfordProgress(payload.oxfordProgress);

  return {
    version: BACKUP_VERSION,
    exportedAt:
      typeof payload.exportedAt === 'string' ? payload.exportedAt : new Date().toISOString(),
    savedWords,
    oxfordProgress,
  };
}

export async function restoreUserBackup(payload: UserBackupPayload): Promise<void> {
  await AsyncStorage.multiSet([
    [SAVED_WORDS_STORAGE_KEY, JSON.stringify(payload.savedWords)],
    [OXFORD_PROGRESS_STORAGE_KEY, JSON.stringify(payload.oxfordProgress)],
  ]);

  DeviceEventEmitter.emit(USER_BACKUP_IMPORTED_EVENT);
}

export function createBackupFileName(date = new Date()): string {
  const stamp = date
    .toISOString()
    .replace(/[:]/g, '-')
    .replace(/\..+$/, '');
  return `voc-backup-${stamp}.json`;
}

export function buildOxfordListExport(
  type: OxfordListType,
  words: string[],
  date = new Date(),
): OxfordListExportPayload {
  const unique: string[] = [];
  const seen = new Set<string>();

  words.forEach((word) => {
    if (typeof word !== 'string') {
      return;
    }
    const normalized = word.trim();
    if (!normalized) {
      return;
    }
    const key = normalized.toLowerCase();
    if (seen.has(key)) {
      return;
    }
    seen.add(key);
    unique.push(normalized);
  });

  return {
    version: BACKUP_VERSION,
    exportedAt: date.toISOString(),
    type,
    total: unique.length,
    items: unique,
  };
}

export function createOxfordListFileName(
  type: OxfordListType,
  date = new Date(),
): string {
  const stamp = date
    .toISOString()
    .replace(/[:]/g, '-')
    .replace(/\..+$/, '');
  return `voc-oxford-${type}-${stamp}.json`;
}
