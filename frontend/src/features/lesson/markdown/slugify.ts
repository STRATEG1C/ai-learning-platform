const FALLBACK_SLUG = 'section';

/** Lowercase, keeps Unicode letters and digits, drops emoji and punctuation, joins words with "-". */
export function slugifyText(text: string): string {
  const slug = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]+/gu, '')
    .trim()
    .replace(/[\s-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || FALLBACK_SLUG;
}

/** Returns `slug(text)`. Repeated slugs get `-2`, `-3`, ... so ids stay unique in one document. */
export function createSlugger(): (text: string) => string {
  const used = new Set<string>();
  return (text) => {
    const base = slugifyText(text);
    let candidate = base;
    for (let n = 2; used.has(candidate); n += 1) candidate = `${base}-${n}`;
    used.add(candidate);
    return candidate;
  };
}
