import { it, expect, vi, afterEach } from 'vitest'
import { readLocal, writeLocal } from '../src/ui/storage'

afterEach(() => {
  vi.unstubAllGlobals()
})
it('handles private mode and missing storage without breaking playback', () => {
  vi.stubGlobal('window', {
    get localStorage() {
      throw Error('blocked')
    },
  })
  expect(writeLocal('last', {})).toBe(false)
  expect(readLocal('last')).toBeUndefined()
})
it('ignores corrupt preferences and limits writes to the app namespace', () => {
  const setItem = vi.fn()
  vi.stubGlobal('window', { localStorage: { getItem: () => '{', setItem } })
  expect(readLocal('last')).toBeUndefined()
  expect(writeLocal('slot2', { instrument: 'drums' })).toBe(true)
  expect(setItem).toHaveBeenCalledWith(
    'manofonia.v1.slot2',
    '{"instrument":"drums"}',
  )
})
