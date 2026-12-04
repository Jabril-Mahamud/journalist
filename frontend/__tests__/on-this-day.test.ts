import { describe, expect, it } from 'vitest'
import { onThisDay, yearsAgo } from '@/lib/on-this-day'

const today = new Date(2026, 11, 4, 9) // 4 Dec 2026, local time
const at = (y: number, m: number, d: number) => ({ created_at: new Date(y, m, d, 12).toISOString() })

describe('onThisDay', () => {
  it('returns same month/day from earlier years, newest first', () => {
    const entries = [at(2024, 11, 4), at(2025, 11, 4), at(2025, 11, 5), at(2026, 11, 4)]
    expect(onThisDay(entries, today)).toEqual([at(2025, 11, 4), at(2024, 11, 4)])
  })

  it('is empty when nothing matches', () => {
    expect(onThisDay([at(2025, 10, 4)], today)).toEqual([])
  })
})

it('labels the gap in years', () => {
  expect(yearsAgo(at(2025, 11, 4).created_at, today)).toBe('1 year ago')
  expect(yearsAgo(at(2023, 11, 4).created_at, today)).toBe('3 years ago')
})
