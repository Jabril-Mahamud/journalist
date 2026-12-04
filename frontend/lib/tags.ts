// A tag starts with a letter so "#1" or "# Heading" never count; the lookbehind keeps
// url fragments (example.com/#x) and "C#" out.
const TAG = /(?<![\p{L}\p{N}_/&#])#(\p{L}[\p{L}\p{N}_-]*)/gu

const stripCode = (md: string) => md.replace(/```[\s\S]*?```/g, ' ').replace(/`[^`\n]*`/g, ' ')

/** Inline #tags in an entry, lowercased, unique, in order of first use. */
export const extractTags = (markdown: string): string[] => {
  const seen = new Set<string>()
  for (const [, tag] of stripCode(markdown).matchAll(TAG)) seen.add(tag.toLowerCase())
  return [...seen]
}

/** Every tag across entries with its entry count, most used first. */
export const tagCounts = (entries: { content: string }[]): { tag: string; count: number }[] => {
  const counts = new Map<string, number>()
  for (const e of entries) for (const t of extractTags(e.content)) counts.set(t, (counts.get(t) ?? 0) + 1)
  return [...counts].map(([tag, count]) => ({ tag, count })).sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
}
