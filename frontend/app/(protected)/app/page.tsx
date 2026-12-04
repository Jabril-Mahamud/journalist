'use client'

import { useEffect, useState } from 'react'
import { JournalEntry } from '@/lib/api'
import { useJournalActions } from '@/components/journal-actions'
import { useEntries } from '@/lib/hooks/useEntries'
import { Skeleton } from '@/components/ui/skeleton'
import { QueryError } from '@/components/query-error'
import { EntryRow } from '@/components/entry-row'
import { PenLine, Flame, Calendar, Shuffle, Pin, History } from 'lucide-react'
import { countWords } from '@/lib/text-stats'
import { onThisDay, yearsAgo } from '@/lib/on-this-day'
import { formatRelativeDate, calculateStreak } from '@/lib/utils'

function getGreeting(): string {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

function formatHeaderDate(): string {
  return new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}

function totalWords(entries: JournalEntry[]): string {
  const total = entries.reduce((sum, e) => sum + countWords(e.content), 0)
  if (total >= 1000) return `${(total / 1000).toFixed(1)}k`
  return String(total)
}

// Skip hides the daily-reflection card until tomorrow, not just until the next visit
const DISMISS_KEY = 'journalist:reflection-dismissed'
const todayKey = () => new Date().toDateString()

function EntrySkeleton() {
  return (
    <div className="py-4 px-3.5">
      <Skeleton className="h-3 w-24 mb-3" />
      <Skeleton className="h-6 w-3/4 mb-2" />
      <Skeleton className="h-4 w-full mb-1" />
      <Skeleton className="h-4 w-2/3 mb-3" />
      <Skeleton className="h-5 w-20 rounded-full" />
    </div>
  )
}

export default function Home() {
  const [suggestionDismissed, setSuggestionDismissed] = useState(false)
  // Read after mount: localStorage doesn't exist during SSR, so the first render must match the server
  useEffect(() => {
    setSuggestionDismissed(localStorage.getItem(DISMISS_KEY) === todayKey())
  }, [])
  const dismissSuggestion = () => {
    localStorage.setItem(DISMISS_KEY, todayKey())
    setSuggestionDismissed(true)
  }
  const { data: entries = [], isLoading, isError, refetch } = useEntries()
  const { openNewEntry, openEntry, openRandomEntry } = useJournalActions()

  const streak = calculateStreak(entries)

  if (isLoading) {
    return (
      <div className="max-w-[760px] mx-auto px-4.5 md:px-7 py-8">
        <div className="mb-7">
          <Skeleton className="h-3 w-48 mb-2" />
          <Skeleton className="h-10 w-64 mb-2" />
          <Skeleton className="h-4 w-32" />
        </div>
        <EntrySkeleton />
        <EntrySkeleton />
        <EntrySkeleton />
      </div>
    )
  }

  if (isError) {
    return (
      <div className="max-w-[760px] mx-auto px-4.5 md:px-7 py-8">
        <QueryError onRetry={() => refetch()} />
      </div>
    )
  }

  const pinned = entries.filter(e => e.pinned)
  const unpinned = entries.filter(e => !e.pinned)
  const memories = onThisDay(entries)
  const today = unpinned.filter(e => formatRelativeDate(e.created_at) === 'Today')
  const yesterday = unpinned.filter(e => formatRelativeDate(e.created_at) === 'Yesterday')
  const groups = [
    { label: 'Pinned', entries: pinned },
    { label: 'Today', entries: today },
    { label: 'Yesterday', entries: yesterday },
  ].filter(g => g.entries.length > 0)

  // Nothing from today/yesterday: fall back to the latest few so Home is never blank
  if (today.length === 0 && yesterday.length === 0 && unpinned.length > 0) {
    groups.push({ label: 'Recent', entries: unpinned.slice(0, 10) })
  }

  return (
    <div className="max-w-[760px] mx-auto px-4.5 md:px-7 py-8 pb-6">
      {/* Header */}
      <div className="mb-7">
        <div className="flex items-center gap-3.5 text-[12.5px] text-muted-foreground mb-1.5 flex-wrap">
          <span>{formatHeaderDate()}</span>
          {streak > 0 && (
            <span className="inline-flex items-center gap-1 text-primary font-semibold">
              <Flame className="h-3 w-3" />
              {streak}-day streak
            </span>
          )}
        </div>
        <div className="flex items-baseline justify-between gap-4 mb-2 flex-wrap">
          <h1 className="font-serif text-[clamp(30px,5vw,52px)] font-medium tracking-tight leading-none">
            {getGreeting()}
          </h1>
          <div className="flex items-center gap-3">
            <span className="text-[13px] text-muted-foreground tabular-nums">
              {entries.length} entries · {totalWords(entries)} words
            </span>
            {entries.length > 1 && (
              <button
                type="button"
                onClick={openRandomEntry}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[10px] text-[12.5px] font-medium text-muted-foreground border border-border hover:bg-secondary hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Shuffle className="h-3 w-3" />
                Surprise me
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Suggestion card */}
      {!suggestionDismissed && <div className="bg-card border border-border rounded-[14px] p-4 md:p-5 mb-7 relative overflow-hidden">
        <div className="absolute left-0 top-0 bottom-0 w-[3px] bg-primary" />
        <div className="flex flex-col md:grid md:grid-cols-[auto_1fr_auto] gap-4 items-start md:items-center">
          <div className="flex flex-row md:flex-col items-center md:items-start gap-2.5">
            <span className="inline-block px-2 py-0.5 bg-primary/10 text-primary rounded-full text-[10.5px] font-semibold">
              Daily reflection
            </span>
            <span className="text-[11px] text-muted-foreground/60">~6 min</span>
          </div>
          <div>
            <h3 className="font-serif text-[19px] font-medium mb-1">Start today&apos;s entry</h3>
            <p className="text-[13px] text-muted-foreground">
              Picks up where you left off with prompts and your top tasks.
            </p>
          </div>
          <div className="flex gap-2 self-end md:self-center">
            <button
              className="px-3.5 py-2 rounded-[10px] text-[13px] font-semibold text-muted-foreground border border-border hover:bg-secondary transition-colors"
              onClick={dismissSuggestion}
            >
              Skip
            </button>
            <button
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-primary text-primary-foreground rounded-[10px] text-[13px] font-semibold hover:brightness-105 active:translate-y-px transition-all"
              onClick={openNewEntry}
            >
              <PenLine className="h-3 w-3" />
              Begin
            </button>
          </div>
        </div>
      </div>}

      {/* On this day */}
      {memories.length > 0 && (
        <section aria-labelledby="on-this-day" className="mb-7 bg-card border border-border rounded-[14px] p-4 md:p-5">
          <h2 id="on-this-day" className="flex items-center gap-2 font-serif text-[13px] font-semibold uppercase tracking-widest text-muted-foreground mb-2">
            <History className="h-3.5 w-3.5" />
            On this day
          </h2>
          <ul className="flex flex-col">
            {memories.map(entry => (
              <li key={entry.id}>
                <button
                  type="button"
                  onClick={() => openEntry(entry)}
                  className="w-full flex items-baseline gap-3 py-1.5 text-left rounded-md hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="font-mono text-[11px] text-muted-foreground w-20 flex-shrink-0">{yearsAgo(entry.created_at)}</span>
                  <span className="font-serif text-[16px] truncate">{entry.title}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Entry groups */}
      {entries.length === 0 ? (
        <div className="flex flex-col items-center gap-2.5 py-9 border border-dashed border-muted-foreground/20 rounded-[14px] text-center">
          <div className="w-11 h-11 rounded-xl bg-secondary flex items-center justify-center text-muted-foreground">
            <Calendar className="h-5 w-5" />
          </div>
          <p className="text-[13.5px] text-muted-foreground">No entries yet. Start journaling!</p>
          <button
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-primary text-primary-foreground rounded-[10px] text-[13px] font-semibold hover:brightness-105 transition-all"
            onClick={openNewEntry}
          >
            <PenLine className="h-3 w-3" />
            Write something
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-7">
          {groups.map(group => (
            <section key={group.label}>
              <header className="flex items-baseline justify-between px-1 pb-2 border-b border-border mb-1.5">
                <h2 className="flex items-center gap-1.5 font-serif text-[13px] font-semibold uppercase tracking-widest text-muted-foreground">
                  {group.label === 'Pinned' && <Pin className="h-3 w-3 text-primary" />}
                  {group.label}
                </h2>
                <span className="text-[11.5px] text-muted-foreground tabular-nums">
                  {group.entries.length}
                </span>
              </header>
              <div className="flex flex-col">
                {group.entries.map(entry => (
                  <EntryRow
                    key={entry.id}
                    entry={entry}
                    onClick={() => openEntry(entry)}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
