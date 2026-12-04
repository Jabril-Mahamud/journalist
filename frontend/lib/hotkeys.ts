type KeyTarget = { tagName?: string; isContentEditable?: boolean } | null

/** True when the key press came from somewhere the user is typing. */
export const isTypingTarget = (el: KeyTarget): boolean => {
  if (!el) return false
  const tag = el.tagName?.toUpperCase()
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || !!el.isContentEditable
}

type KeyEventLike = {
  key: string
  metaKey: boolean
  ctrlKey: boolean
  altKey: boolean
  target: KeyTarget
}

export type Hotkey = 'new-entry' | 'palette' | null

/** Map a keydown to an app hotkey; bare letters never fire while typing. */
export const matchHotkey = (e: KeyEventLike): Hotkey => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') return 'palette'
  if (e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target)) return null
  if (e.key === 'n' || e.key === 'N') return 'new-entry'
  return null
}
