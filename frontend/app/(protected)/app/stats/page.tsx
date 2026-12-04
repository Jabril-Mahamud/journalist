'use client'

import { useMemo } from 'react'
import { BarChart3, PenLine, RotateCw } from 'lucide-react'
import { useEntries } from '@/lib/hooks/useEntries'
import { computeStats, WEEKDAYS } from '@/lib/stats'
import { useJournalActions } from '@/components/journal-actions'
import { Skeleton } from '@/components/ui/skeleton'
import { getReadableTextColor } from '@/lib/utils'

const compact = (n: number) => (n >= 10_000 ? `${(n / 1000).toFixed(1)}k` : n.toLocaleString())

function Tile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="bg-card border border-border rounded-[14px] p-4">
      <div className="text-[12px] text-muted-foreground mb-1">{label}</div>
      <div className="font-serif text-[30px] leading-none font-medium tabular-nums">{value}</div>
      {hint && <div className="text-[11.5px] text-muted-foreground mt-1.5">{hint}</div>}
    </div>
  )
}

export default function StatsPage() {
  const { data: entries = [], isLoading, isError, refetch } = useEntries()
  const { openNewEntry } = useJournalActions()
  const stats = useMemo(() => computeStats(entries), [entries])
  const peak = Math.max(1, ...stats.weekdayCounts)

  return (
    <div className="max-w-[760px] mx-auto px-4.5 md:px-7 py-8">
      <header className="mb-7">
        <h1 className="font-serif text-[clamp(30px,5vw,44px)] font-medium tracking-tight leading-none mb-2">Writing stats</h1>
        <p className="text-[13.5px] text-muted-foreground">How, when and how much you write.</p>
      </header>

      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3" aria-busy="true" aria-label="Loading stats">
          {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-[92px] rounded-[14px]" />)}
        </div>
      ) : isError ? (
        <div role="alert" className="flex flex-col items-center gap-2.5 py-9 border border-dashed border-destructive/30 rounded-[14px] text-center">
          <p className="text-[13.5px] text-muted-foreground">Couldn&apos;t load your entries.</p>
          <button type="button" onClick={() => refetch()} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] text-[13px] font-semibold border border-border hover:bg-secondary transition-colors">
            <RotateCw className="h-3 w-3" /> Try again
          </button>
        </div>
      ) : stats.totalEntries === 0 ? (
        <div className="flex flex-col items-center gap-2.5 py-9 border border-dashed border-muted-foreground/20 rounded-[14px] text-center">
          <div className="w-11 h-11 rounded-xl bg-secondary flex items-center justify-center text-muted-foreground">
            <BarChart3 className="h-5 w-5" />
          </div>
          <p className="text-[13.5px] text-muted-foreground">Stats appear after your first entry.</p>
          <button type="button" onClick={openNewEntry} className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-primary text-primary-foreground rounded-[10px] text-[13px] font-semibold hover:brightness-105 transition-all">
            <PenLine className="h-3 w-3" /> Write something
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-7">
          <section aria-label="Totals" className="grid grid-cols-2 md:grid-cols-3 gap-3">
            <Tile label="Entries" value={compact(stats.totalEntries)} hint={`over ${stats.activeDays} ${stats.activeDays === 1 ? 'day' : 'days'}`} />
            <Tile label="Words" value={compact(stats.totalWords)} />
            <Tile label="Avg words / entry" value={compact(stats.avgWords)} />
            <Tile label="Current streak" value={`${stats.currentStreak}d`} hint={stats.currentStreak ? 'keep it going' : 'write today to start one'} />
            <Tile label="Longest streak" value={`${stats.longestStreak}d`} />
            <Tile label="Most active day" value={stats.mostActiveWeekday ?? '—'} />
          </section>

          <section aria-labelledby="weekday-heading" className="bg-card border border-border rounded-[14px] p-4 md:p-5">
            <h2 id="weekday-heading" className="font-serif text-[13px] font-semibold uppercase tracking-widest text-muted-foreground mb-4">
              Entries by weekday
            </h2>
            <ul className="grid grid-cols-7 gap-2 items-end h-40">
              {WEEKDAYS.map((day, i) => {
                const count = stats.weekdayCounts[i]
                return (
                  <li key={day} className="flex flex-col items-center justify-end gap-1.5 h-full" aria-label={`${day}: ${count} ${count === 1 ? 'entry' : 'entries'}`}>
                    <span className="text-[11px] text-muted-foreground tabular-nums">{count || ''}</span>
                    <div
                      className={`w-full max-w-10 rounded-t-md ${day === stats.mostActiveWeekday ? 'bg-primary' : 'bg-primary/35'}`}
                      style={{ height: `${Math.max(4, (count / peak) * 100)}%` }}
                    />
                    <span className="text-[11.5px] font-medium text-muted-foreground">{day}</span>
                  </li>
                )
              })}
            </ul>
          </section>

          {stats.topProjects.length > 0 && (
            <section aria-labelledby="projects-heading" className="bg-card border border-border rounded-[14px] p-4 md:p-5">
              <h2 id="projects-heading" className="font-serif text-[13px] font-semibold uppercase tracking-widest text-muted-foreground mb-3">
                Top projects
              </h2>
              <ul className="flex flex-col gap-2.5">
                {stats.topProjects.map(p => (
                  <li key={p.name} className="flex items-center gap-3">
                    <span
                      className="inline-flex px-2 py-0.5 rounded-full text-[11px] font-medium capitalize w-28 justify-center truncate"
                      style={{ backgroundColor: p.color, color: getReadableTextColor(p.color) }}
                    >
                      {p.name}
                    </span>
                    <div className="flex-1 h-2 rounded-full bg-secondary overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${(p.count / stats.totalEntries) * 100}%`, backgroundColor: p.color }} />
                    </div>
                    <span className="text-[12px] text-muted-foreground tabular-nums w-8 text-right">{p.count}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </div>
  )
}
