import { describe, expect, it } from 'vitest'
import { extractTags, tagCounts } from '@/lib/tags'

describe('extractTags', () => {
  it('finds inline tags, lowercased and unique', () => {
    expect(extractTags('Shipped it #Win. Feeling #grateful and #win again')).toEqual(['win', 'grateful'])
  })

  it('ignores headings, numbers and issue refs', () => {
    expect(extractTags('# Heading\n## Sub\nFixed #42')).toEqual([])
  })

  it('ignores url fragments, C# and code', () => {
    expect(extractTags('see https://x.dev/page#section, I like C# `#notatag`\n```\n#nope\n```')).toEqual([])
  })

  it('accepts tags at line start, in parens, with dashes and unicode', () => {
    expect(extractTags('#deep-work (#café) #日記')).toEqual(['deep-work', 'café', '日記'])
  })
})

it('tagCounts counts entries per tag, most used first', () => {
  const entries = [{ content: '#a #b' }, { content: '#b #b' }, { content: 'none' }]
  expect(tagCounts(entries)).toEqual([{ tag: 'b', count: 2 }, { tag: 'a', count: 1 }])
})
