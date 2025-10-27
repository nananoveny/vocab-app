const DEFAULT_IMAGE_SIZE = { width: 600, height: 400 };

function sanitizeQuery(word: string) {
  return word
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\\s-]/g, '')
    .replace(/\\s+/g, ' ')
    .trim();
}

export function buildWordImageUrl(word: string, size = DEFAULT_IMAGE_SIZE) {
  const query = sanitizeQuery(word);
  const { width, height } = size;
  const seed = encodeURIComponent(query || 'vocabulary');
  return `https://picsum.photos/seed/${seed}/${width}/${height}`;
}
