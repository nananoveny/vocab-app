export type DefinitionDetail = {
  definition: string;
  example?: string;
  synonyms?: string[];
  antonyms?: string[];
  translationVi?: string;
  exampleVi?: string;
};

export type MeaningGroup = {
  partOfSpeech: string;
  definitions: DefinitionDetail[];
};

export type VocabularyEntry = {
  word: string;
  phonetic?: string;
  audioUrl?: string;
  meanings: MeaningGroup[];
  sourceUrls?: string[];
  note?: string;
  imageUrl?: string;
};

export type SavedVocabularyEntry = VocabularyEntry & {
  savedAt: number;
};
