import { beforeEach, describe, expect, it } from 'vitest'
import { clearDraft, draftKey, hasContent, loadDraft, saveDraft } from '@/lib/draft-store'

const memoryStore = () => {
  const data = new Map<string, string>()
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
    data,
  }
}

const draft = { title: 'Morning', content: 'woke early', project_names: ['life'], templateId: null, templateContent: '', templateValues: {} }
const DAY = 24 * 60 * 60 * 1000

describe('draft store', () => {
  let store: ReturnType<typeof memoryStore>
  beforeEach(() => { store = memoryStore() })

  it('round-trips a draft per user', () => {
    saveDraft('u1', draft, 1000, store)
    expect(loadDraft('u1', 2000, store)).toEqual({ ...draft, savedAt: 1000 })
    expect(loadDraft('u2', 2000, store)).toBeNull()
  })

  it('drops drafts older than a week', () => {
    saveDraft('u1', draft, 0, store)
    expect(loadDraft('u1', 8 * DAY, store)).toBeNull()
    expect(store.data.has(draftKey('u1'))).toBe(false)
  })

  it('drops corrupt json instead of throwing', () => {
    store.setItem(draftKey('u1'), '{nope')
    expect(loadDraft('u1', 0, store)).toBeNull()
  })

  it('clears', () => {
    saveDraft('u1', draft, 0, store)
    clearDraft('u1', store)
    expect(loadDraft('u1', 0, store)).toBeNull()
  })

  it('swallows storage errors', () => {
    const full = { ...store, setItem: () => { throw new Error('QuotaExceededError') } }
    expect(() => saveDraft('u1', draft, 0, full)).not.toThrow()
  })
})

describe('hasContent', () => {
  it('ignores whitespace-only drafts unless a template field was touched', () => {
    expect(hasContent({ title: ' ', content: '\n', templateValues: {} }, false)).toBe(false)
    expect(hasContent({ title: '', content: '', templateValues: { a: '3' } }, true)).toBe(true)
    expect(hasContent({ title: 'x', content: '', templateValues: {} }, false)).toBe(true)
  })
})
