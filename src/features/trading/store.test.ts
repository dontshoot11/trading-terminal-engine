import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { parseAmount, profit, quote, useTerminal } from './store'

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

it.each([
  ['9.99', false],
  ['10', true],
  ['10,01', true],
  ['9999.99', true],
  ['10000', true],
  ['10000.01', false],
  ['10.001', false],
  ['', false],
  ['1e3', false],
] as const)('checks the amount "%s" against the available balance', (amount, allowed) => {
  const amountCents = parseAmount(amount)
  state().open('up', { amountCents, duration: 5 })
  expect(!!state().active).toBe(allowed)
  expect(state().balanceCents).toBe(1_000_000 - (allowed ? amountCents : 0))
})

it.each([0, 1])('settles once at or just after expiry (+%i ms)', (delay) => {
  state().select('ETHUSD')
  const entry = quote(state())
  state().open('down', { amountCents: parseAmount('1234,5'), duration: 10 })
  state().open('up', { amountCents: 1000, duration: 5 })
  state().resetBalance()
  expect(state().balanceCents).toBe(876_550)
  vi.advanceTimersByTime(9_999)
  state().tick()
  expect(state().active?.direction).toBe('down')
  vi.advanceTimersByTime(1 + delay)
  state().tick()
  const exit = quote(state())
  expect(state().active).toBeNull()
  expect(state().closed).toMatchObject({ openPrice: entry, closePrice: exit })
  const balance = state().balanceCents
  expect(balance).toBe(1_000_000 + Math.round((123_450 * (entry - exit)) / entry))
  state().close()
  state().tick()
  expect(state().balanceCents).toBe(balance)
  expect(state().closed?.closePrice).toBe(exit)
})

it('settles an early close and resets the balance without resetting the market', () => {
  state().open('up', { amountCents: 1_000_000, duration: 5 })
  state().tick()
  state().close()
  const balance = state().balanceCents
  expect(balance).not.toBe(1_000_000)
  vi.advanceTimersByTime(5000)
  state().tick()
  expect(state().balanceCents).toBe(balance)
  const before = state().markets
  state().resetBalance()
  expect(state().balanceCents).toBe(1_000_000)
  expect(state().markets).toBe(before)
})

it.each([
  ['up', 3499.83, 0],
  ['up', 3500.18, 0.01],
  ['down', 3500.18, -0.01],
  ['down', 3465, 1],
] as const)('rounds the %s return on $100 at %s', (direction, price, expected) => {
  const order = { amountCents: 10_000, duration: 5, expiresAt: Date.now() + 5000 } as const
  expect(profit({ direction, openPrice: 3500, order }, price)).toBe(expected)
})
