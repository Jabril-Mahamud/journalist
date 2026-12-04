const WORDS_PER_MINUTE = 200

/** Words a reader sees: markdown syntax, template markers and links don't count. */
export const countWords = (markdown: string): number => {
  const text = markdown
    .replace(/```[\s\S]*?```/g, ' ')          // fenced code
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1') // links/images keep their label
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/[#>*_~`|-]+/g, ' ')              // markdown punctuation
  return text.split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w)).length
}

/** Whole minutes, at least 1 for any non-empty text. */
export const readingMinutes = (words: number): number =>
  words === 0 ? 0 : Math.max(1, Math.round(words / WORDS_PER_MINUTE))

export const formatTextStats = (markdown: string): string => {
  const words = countWords(markdown)
  return `${words.toLocaleString()} ${words === 1 ? 'word' : 'words'} · ${readingMinutes(words)} min read`
}
