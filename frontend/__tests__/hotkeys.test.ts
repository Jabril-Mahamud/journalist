import { describe, expect, it } from 'vitest'
import { matchHotkey } from '@/lib/hotkeys'

const key = (k: string, extra: Partial<Parameters<typeof matchHotkey>[0]> = {}) => ({
  key: k, metaKey: false, ctrlKey: false, altKey: false, target: { tagName: 'BODY' }, ...extra,
})

describe('matchHotkey', () => {
  it('opens a new entry on N', () => {
    expect(matchHotkey(key('n'))).toBe('new-entry')
    expect(matchHotkey(key('N'))).toBe('new-entry')
  })

  it('ignores N while typing in a field', () => {
    expect(matchHotkey(key('n', { target: { tagName: 'TEXTAREA' } }))).toBeNull()
    expect(matchHotkey(key('n', { target: { tagName: 'input' } }))).toBeNull()
    expect(matchHotkey(key('n', { target: { tagName: 'DIV', isContentEditable: true } }))).toBeNull()
  })

  it('opens the palette on Cmd+K or Ctrl+K, even from a field', () => {
    expect(matchHotkey(key('k', { metaKey: true }))).toBe('palette')
    expect(matchHotkey(key('K', { ctrlKey: true, target: { tagName: 'INPUT' } }))).toBe('palette')
  })

  it('leaves browser shortcuts alone', () => {
    expect(matchHotkey(key('n', { ctrlKey: true }))).toBeNull()
    expect(matchHotkey(key('x'))).toBeNull()
  })
})
