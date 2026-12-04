import type { JournalEntry } from '@/lib/api'
import { calculateStreak } from '@/lib/utils'
import { countWords } from '@/lib/text-stats'

export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const

export type WritingStats = {
  totalEntries: number
  totalWords: number
  avgWords: number
  activeDays: number
  currentStreak: number
  longestStreak: number
  /** Entry counts, Monday first */
  weekdayCounts: number[]
  mostActiveWeekday: (typeof WEEKDAYS)[number] | null
  topProjects: { name: string; color: string; count: number }[]
}

type StatsEntry = Pick<JournalEntry, 'content' | 'created_at' | 'projects'>

const DAY_MS = 24 * 60 * 60 * 1000

/** Local calendar day as a UTC-midnight timestamp, so day gaps are exact across DST. */
const localDay = (iso: string) => {
  const d = new Date(iso)
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())
}

const longestRun = (days: number[]): number => {
  let best = 0
  let run = 0
  days.forEach((day, i) => {
    run = i > 0 && day - days[i - 1] === DAY_MS ? run + 1 : 1
    best = Math.max(best, run)
  })
  return best
}

export const computeStats = (entries: StatsEntry[], today: Date = new Date()): WritingStats => {
  const totalWords = entries.reduce((sum, e) => sum + countWords(e.content), 0)
  const days = [...new Set(entries.map(e => localDay(e.created_at)))].sort((a, b) => a - b)

  const weekdayCounts = Array<number>(7).fill(0)
  for (const e of entries) weekdayCounts[(new Date(e.created_at).getDay() + 6) % 7]++
  const peak = Math.max(...weekdayCounts)

  const projects = new Map<string, { name: string; color: string; count: number }>()
  for (const p of entries.flatMap(e => e.projects ?? [])) {
    const cur = projects.get(p.name) ?? { name: p.name, color: p.color, count: 0 }
    projects.set(p.name, { ...cur, count: cur.count + 1 })
  }

  return {
    totalEntries: entries.length,
    totalWords,
    avgWords: entries.length ? Math.round(totalWords / entries.length) : 0,
    activeDays: days.length,
    currentStreak: calculateStreak(entries, today),
    longestStreak: longestRun(days),
    weekdayCounts,
    mostActiveWeekday: peak > 0 ? WEEKDAYS[weekdayCounts.indexOf(peak)] : null,
    topProjects: [...projects.values()].sort((a, b) => b.count - a.count).slice(0, 5),
  }
}
