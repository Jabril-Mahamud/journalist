"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { BarChart3, Calendar, Home, LayoutGrid, PenLine, Settings, Shuffle, FileText } from "lucide-react"
import { JournalEntry } from "@/lib/api"
import { useEntries } from "@/lib/hooks/useEntries"
import { matchHotkey } from "@/lib/hotkeys"
import { formatDate } from "@/lib/utils"
import { NewEntryDialog } from "@/components/new-entry-dialog"
import { EntryDialog } from "@/components/entry-dialog"
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command"

type JournalActions = {
  openNewEntry: () => void
  openEntry: (entry: JournalEntry) => void
  openRandomEntry: () => void
  openPalette: () => void
}

const JournalActionsContext = React.createContext<JournalActions | null>(null)

export const useJournalActions = () => {
  const ctx = React.useContext(JournalActionsContext)
  if (!ctx) throw new Error("useJournalActions must be used inside JournalActionsProvider")
  return ctx
}

const PAGES = [
  { label: "Today", href: "/app", icon: Home },
  { label: "All entries", href: "/app/all", icon: LayoutGrid },
  { label: "Calendar", href: "/app/calendar", icon: Calendar },
  { label: "Writing stats", href: "/app/stats", icon: BarChart3 },
  { label: "Settings", href: "/app/settings", icon: Settings },
]

/** Owns the app-wide dialogs so any page, the sidebar or a hotkey can open them. */
export function JournalActionsProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const { data: entries = [] } = useEntries()
  const [newOpen, setNewOpen] = React.useState(false)
  const [paletteOpen, setPaletteOpen] = React.useState(false)
  const [entryId, setEntryId] = React.useState<number | null>(null)
  const [entryOpen, setEntryOpen] = React.useState(false)

  // Read from the cache so the open dialog reflects edits (e.g. pinning) without a reload
  const entry = entries.find(e => e.id === entryId) ?? null

  const actions = React.useMemo<JournalActions>(() => ({
    openNewEntry: () => setNewOpen(true),
    openEntry: (e) => {
      setEntryId(e.id)
      setEntryOpen(true)
    },
    openRandomEntry: () => {
      if (entries.length === 0) return
      const pick = entries[Math.floor(Math.random() * entries.length)]
      setEntryId(pick.id)
      setEntryOpen(true)
    },
    openPalette: () => setPaletteOpen(true),
  }), [entries])

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const hotkey = matchHotkey({
        key: e.key, metaKey: e.metaKey, ctrlKey: e.ctrlKey, altKey: e.altKey,
        target: e.target as HTMLElement | null,
      })
      if (!hotkey) return
      // Bare N must not fire on top of an open dialog (Esc/close stays with Radix)
      const dialogOpen = !!document.querySelector('[role="dialog"]')
      if (hotkey === "new-entry" && dialogOpen) return
      e.preventDefault()
      if (hotkey === "palette") setPaletteOpen(o => !o)
      else setNewOpen(true)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  const run = (fn: () => void) => {
    setPaletteOpen(false)
    fn()
  }

  return (
    <JournalActionsContext.Provider value={actions}>
      {children}

      <CommandDialog
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        title="Command palette"
        description="Jump to a page or search your entries"
      >
        <CommandInput placeholder="Search entries or jump to…" />
        <CommandList>
          <CommandEmpty>No matches.</CommandEmpty>
          <CommandGroup heading="Actions">
            <CommandItem onSelect={() => run(actions.openNewEntry)}>
              <PenLine />
              New entry
              <CommandShortcut>N</CommandShortcut>
            </CommandItem>
            <CommandItem onSelect={() => run(actions.openRandomEntry)} disabled={entries.length === 0}>
              <Shuffle />
              Surprise me (random entry)
            </CommandItem>
          </CommandGroup>
          <CommandGroup heading="Go to">
            {PAGES.map(p => (
              <CommandItem key={p.href} onSelect={() => run(() => router.push(p.href))}>
                <p.icon />
                {p.label}
              </CommandItem>
            ))}
          </CommandGroup>
          {entries.length > 0 && (
            <>
              <CommandSeparator />
              <CommandGroup heading="Entries">
                {entries.map(e => (
                  <CommandItem
                    key={e.id}
                    // cmdk matches on value: include content so body text is searchable too
                    value={`${e.title} ${e.content.slice(0, 500)} #${e.id}`}
                    onSelect={() => run(() => actions.openEntry(e))}
                  >
                    <FileText />
                    <span className="truncate">{e.title}</span>
                    <CommandShortcut>{formatDate(e.created_at)}</CommandShortcut>
                  </CommandItem>
                ))}
              </CommandGroup>
            </>
          )}
        </CommandList>
      </CommandDialog>

      <NewEntryDialog open={newOpen} onOpenChange={setNewOpen} />
      <EntryDialog entry={entry} open={entryOpen} onOpenChange={setEntryOpen} />
    </JournalActionsContext.Provider>
  )
}
