/** Unsaved new-entry state, kept in localStorage so closing the dialog never loses writing. */
export type Draft = {
  title: string
  content: string
  project_names: string[]
  templateId: number | null
  /** Template body with placeholders already resolved, so restored fields line up */
  templateContent: string
  templateValues: Record<string, string>
  savedAt: number
}

type KeyValueStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000

// Per user: a shared browser must not hand one person's draft to another
export const draftKey = (userId: string) => `journalist:draft:${userId}`

const browserStore = (): KeyValueStore | null =>
  typeof window === 'undefined' ? null : window.localStorage

export const hasContent = (d: Pick<Draft, 'title' | 'content' | 'templateValues'>, templateTouched: boolean) =>
  d.title.trim() !== '' || d.content.trim() !== '' || templateTouched

export const loadDraft = (userId: string, now = Date.now(), store = browserStore()): Draft | null => {
  const raw = store?.getItem(draftKey(userId))
  if (!raw) return null
  try {
    const draft = JSON.parse(raw) as Draft
    if (typeof draft.savedAt !== 'number' || now - draft.savedAt > MAX_AGE_MS) {
      store?.removeItem(draftKey(userId))
      return null
    }
    return draft
  } catch {
    store?.removeItem(draftKey(userId))
    return null
  }
}

export const saveDraft = (userId: string, draft: Omit<Draft, 'savedAt'>, now = Date.now(), store = browserStore()) => {
  try {
    store?.setItem(draftKey(userId), JSON.stringify({ ...draft, savedAt: now }))
  } catch {
    // Quota exceeded or storage disabled: autosave is best-effort, writing must not break
  }
}

export const clearDraft = (userId: string, store = browserStore()) => store?.removeItem(draftKey(userId))
