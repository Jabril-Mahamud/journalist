type Dated = { created_at: string }

/** Entries written on today's month/day in earlier years, newest first. */
export const onThisDay = <T extends Dated>(entries: T[], today: Date = new Date()): T[] =>
  entries
    .filter(e => {
      const d = new Date(e.created_at)
      return d.getMonth() === today.getMonth()
        && d.getDate() === today.getDate()
        && d.getFullYear() < today.getFullYear()
    })
    .sort((a, b) => b.created_at.localeCompare(a.created_at))

/** "1 year ago", "3 years ago" for an on-this-day entry. */
export const yearsAgo = (createdAt: string, today: Date = new Date()): string => {
  const n = today.getFullYear() - new Date(createdAt).getFullYear()
  return `${n} ${n === 1 ? 'year' : 'years'} ago`
}
