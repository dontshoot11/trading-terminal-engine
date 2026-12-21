import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { profit, quote, useTerminal } from './store'

const state = useTerminal.getState

beforeEach(() => {
  useTerminal.setState(useTerminal.getInitialState(), true)
  vi.useFakeTimers()
  vi.setSystemTime(state().markets.BTCUSD.ticks.at(-1)!.time * 1000)
})
afterEach(() => vi.useRealTimers())

it('keeps the original position open until the user closes it', () => {
  const entry = quote(state())
  state().open('up')
  state().select('ETHUSD')
  state().open('down')
  vi.advanceTimersByTime(60_000)
  state().tick()
  expect(state().asset).toBe('BTCUSD')
  expect(state().active).toEqual({ direction: 'up', openPrice: entry })
  const exit = quote(state())
  expect(exit).not.toBe(entry)
  state().close()
  vi.advanceTimersByTime(1000)
  state().tick()
  state().close()
  expect(state().active).toBeNull()
  expect(state().closed).toEqual({ direction: 'up', openPrice: entry, closePrice: exit })
})

it('opens the next position at the selected market price', () => {
  state().open('up')
  state().close()
  state().select('ETHUSD')
  expect(state().closed).toBeNull()
  state().open('down')
  expect(state().active).toEqual({
    direction: 'down',
    openPrice: state().markets.ETHUSD.ticks.at(-1)!.value,
  })
})

it.each([
  ['up', 3485.99, -0.01],
  ['up', 3486, 0],
  ['up', 3486.01, 0.01],
  ['down', 3485.99, 0.01],
  ['down', 3486, 0],
  ['down', 3486.01, -0.01],
] as const)('calculates %s at %s in whole cents', (direction, price, expected) => {
  expect(profit({ direction, openPrice: 3486 }, price)).toBe(expected)
})

it('replaces quotes in the same second and keeps the time series ordered', () => {
  const history = () => state().markets.BTCUSD.ticks
  const count = history().length
  const last = history().at(-1)!
  state().tick()
  expect(history()).toHaveLength(count)
  expect(quote(state())).not.toBe(last.value)
  vi.advanceTimersByTime(1000)
  state().tick()
  expect(history()).toHaveLength(count + 1)
  const current = history()
  vi.setSystemTime(last.time * 1000)
  state().tick()
  expect(history()).toEqual(current)
})
