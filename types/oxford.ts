export type OxfordLevel = 'A1' | 'A2' | 'B1' | 'B2';

export type OxfordWord = {
  level: OxfordLevel;
  headword: string;
  descriptor: string;
  raw: string;
  examples?: string[];
  definition?: string;
  example?: string;
  partOfSpeech?: string;
  relatedForms?: string[];
  synonyms?: string[];
  antonyms?: string[];
  collocations?: string[];
  phonetic?: string;
  vietnameseTranslation?: string;
};

export const OXFORD_LEVELS: OxfordLevel[] = ['A1', 'A2', 'B1', 'B2'];

export type OxfordProgressState = {
  learned: string[];
  favourites: string[];
};
