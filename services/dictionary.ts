import rawOxfordWords from '@/data/oxford-3000.json';
import type { OxfordWord } from '@/types/oxford';
import type { DefinitionDetail, VocabularyEntry, MeaningGroup } from '@/types/vocabulary';

const OXFORD_WORDS = rawOxfordWords as OxfordWord[];
const WORD_MAP = new Map<string, OxfordWord>();

OXFORD_WORDS.forEach((item) => {
  WORD_MAP.set(item.headword.trim().toLowerCase(), item);
});

function normalize(text: string) {
  return text.trim().toLowerCase();
}

function splitParts(value?: string) {
  if (!value) {
    return [];
  }
  return value
    .split(/[;,/]/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function buildDefinitions(entry: OxfordWord): DefinitionDetail[] {
  const definitions: DefinitionDetail[] = [];

  const baseDefinition = entry.definition ?? `Core meaning of "${entry.headword}" (level ${entry.level}).`;
  const baseExample = entry.example ?? entry.examples?.[0];

  const baseDetail: DefinitionDetail = {
    definition: baseDefinition,
    example: baseExample,
  };

  if (entry.synonyms?.length) {
    baseDetail.synonyms = entry.synonyms;
  }

  if (entry.antonyms?.length) {
    baseDetail.antonyms = entry.antonyms;
  }

  if (entry.vietnameseTranslation) {
    baseDetail.translationVi = entry.vietnameseTranslation;
  }

  definitions.push(baseDetail);

  if (entry.examples) {
    entry.examples.slice(1).forEach((example) => {
      definitions.push({
        definition: `Ví dụ: ${example}`,
        example,
        translationVi: entry.vietnameseTranslation,
      });
    });
  }

  if (entry.collocations?.length) {
    definitions.push({
      definition: `Collocations: ${entry.collocations.join(', ')}`,
      translationVi: entry.vietnameseTranslation,
    });
  }

  return definitions;
}

function buildMeanings(entry: OxfordWord): MeaningGroup[] {
  const parts = splitParts(entry.partOfSpeech ?? entry.descriptor);
  const definitions = buildDefinitions(entry);

  if (!parts.length) {
    return [
      {
        partOfSpeech: 'word',
        definitions,
      },
    ];
  }

  return parts.map((part) => ({
    partOfSpeech: part,
    definitions: definitions.map((definition) => ({ ...definition })),
  }));
}

export async function lookupWord(query: string): Promise<VocabularyEntry[]> {
  const normalized = normalize(query);

  if (!normalized) {
    return [];
  }

  const word = WORD_MAP.get(normalized);

  if (!word) {
    return [];
  }

  return [createVocabularyEntryFromOxford(word)];
}

export function createVocabularyEntryFromOxford(entry: OxfordWord): VocabularyEntry {
  const meanings = buildMeanings(entry);
  return {
    word: entry.headword,
    phonetic: entry.phonetic,
    meanings,
    sourceUrls: ['Oxford 3000™ (offline dataset)'],
    note: entry.raw,
  };
}

export function getOxfordWord(query: string) {
  return WORD_MAP.get(normalize(query));
}
