import { RotateCw } from "lucide-react"

/** Shown when a list query fails, so a network error never masquerades as "no entries". */
export function QueryError({ onRetry, what = "your entries" }: { onRetry: () => void; what?: string }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-2.5 py-9 border border-dashed border-destructive/30 rounded-[14px] text-center">
      <p className="text-[13.5px] text-muted-foreground">Couldn&apos;t load {what}. Check your connection and try again.</p>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] text-[13px] font-semibold border border-border hover:bg-secondary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <RotateCw className="h-3 w-3" /> Try again
      </button>
    </div>
  )
}
