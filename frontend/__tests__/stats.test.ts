import { describe, expect, it } from 'vitest'
import { computeStats } from '@/lib/stats'

const at = (y: number, m: number, d: number, h = 12, content = 'one two three', projects: { name: string; color: string }[] = []) => ({
  created_at: new Date(y, m, d, h).toISOString(),
  content,
  projects: projects.map((p, i) => ({ ...p, id: i, created_at: '' })),
})
const today = new Date(2026, 0, 2, 9) // Fri 2 Jan 2026

describe('computeStats', () => {
  it('is all zeros for no entries', () => {
    const s = computeStats([], today)
    expect(s).toMatchObject({ totalEntries: 0, totalWords: 0, avgWords: 0, currentStreak: 0, longestStreak: 0, mostActiveWeekday: null })
  })

  it('counts streaks across a year boundary and two entries on one day', () => {
    const entries = [at(2025, 11, 30), at(2025, 11, 31), at(2025, 11, 31, 20), at(2026, 0, 1), at(2026, 0, 2)]
    const s = computeStats(entries, today)
    expect(s.currentStreak).toBe(4)
    expect(s.longestStreak).toBe(4)
    expect(s.activeDays).toBe(4)
  })

  it('keeps the longest streak after a gap', () => {
    const entries = [at(2025, 10, 1), at(2025, 10, 2), at(2025, 10, 3), at(2026, 0, 2)]
    const s = computeStats(entries, today)
    expect(s.longestStreak).toBe(3)
    expect(s.currentStreak).toBe(1)
  })

  it('sums words and averages them', () => {
    const s = computeStats([at(2026, 0, 1, 12, 'a b'), at(2026, 0, 2, 12, 'a b c d')], today)
    expect(s.totalWords).toBe(6)
    expect(s.avgWords).toBe(3)
  })

  it('buckets weekdays monday-first', () => {
    const s = computeStats([at(2025, 11, 29), at(2026, 0, 5), at(2026, 0, 4)], today) // Mon, Mon, Sun
    expect(s.weekdayCounts).toEqual([2, 0, 0, 0, 0, 0, 1])
    expect(s.mostActiveWeekday).toBe('Mon')
  })

  it('ranks projects by entry count', () => {
    const work = { name: 'work', color: '#f00' }
    const life = { name: 'life', color: '#0f0' }
    const s = computeStats([at(2026, 0, 1, 12, 'x', [work, life]), at(2026, 0, 2, 12, 'x', [work])], today)
    expect(s.topProjects.map(p => [p.name, p.count])).toEqual([['work', 2], ['life', 1]])
  })
})
