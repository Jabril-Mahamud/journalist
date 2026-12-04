import { describe, expect, it } from 'vitest'
import { countWords, formatTextStats, readingMinutes } from '@/lib/text-stats'

describe('countWords', () => {
  it('returns 0 for empty or whitespace', () => {
    expect(countWords('')).toBe(0)
    expect(countWords('  \n\t ')).toBe(0)
  })

  it('ignores markdown syntax and bullets', () => {
    expect(countWords('## Morning\n- coffee\n- **long** walk')).toBe(4)
  })

  it('keeps link labels but drops urls and code blocks', () => {
    expect(countWords('read [the docs](https://x.y) at https://a.b\n```\nconst x = 1\n```')).toBe(4)
  })

  it('counts non-latin words', () => {
    expect(countWords('café naïve 日本')).toBe(3)
  })
})

describe('readingMinutes', () => {
  it('is 0 for nothing and at least 1 otherwise', () => {
    expect(readingMinutes(0)).toBe(0)
    expect(readingMinutes(5)).toBe(1)
    expect(readingMinutes(450)).toBe(2)
  })
})

it('formats singular and plural', () => {
  expect(formatTextStats('hello')).toBe('1 word · 1 min read')
  expect(formatTextStats('')).toBe('0 words · 0 min read')
})
