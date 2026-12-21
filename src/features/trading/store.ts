import { create } from 'zustand'
import { DURATIONS, INITIAL_BALANCE_CENTS, MIN_CENTS } from '../../shared/config'
import type { AssetId, Direction, Order, Tick, Trade } from '../../shared/types'
import { createHistory, createNextTick } from './ticks'

interface Market {
  ticks: Tick[]
  seed: number
}

interface Terminal {
  asset: AssetId
  markets: Record<AssetId, Market>
  balanceCents: number
  resetBalance: () => void
  active: Trade | null
  closed: (Trade & { closePrice: number }) | null
  select: (asset: AssetId) => void
  tick: () => void
  open: (direction: Direction, order?: Order) => void
  close: () => void
}

function advance({ ticks, seed }: Market, asset: AssetId, now: number): Market {
  const last = ticks.at(-1)!
  const next = createNextTick(asset, last, seed, now)
  if (next.tick.time < last.time) return { ticks, seed }
  const previous = next.tick.time === last.time ? ticks.slice(0, -1) : ticks.slice(-119)
  return { ticks: [...previous, next.tick], seed: next.seed }
}

export const quote = ({ markets, asset }: Pick<Terminal, 'markets' | 'asset'>) =>
  markets[asset].ticks.at(-1)!.value

/** Convert the amount field to whole cents. Zero blocks orders with invalid input. */
export function parseAmount(value: string) {
  const parts = /^(\d{1,12})(?:[.,](\d{1,2}))?$/.exec(value)
  if (!parts) return 0
  return Number(parts[1]) * 100 + Number((parts[2] ?? '').padEnd(2, '0'))
}

export const validAmount = (cents: number, balanceCents: number) =>
  Number.isSafeInteger(cents) && cents >= MIN_CENTS && cents <= balanceCents

function profitCents({ direction, openPrice, order }: Trade, price: number) {
  const entry = Math.round(openPrice * 100)
  const change = Math.round(price * 100) - entry
  const cents = order
    ? Math.round((Math.abs(change) * order.amountCents) / entry)
    : Math.abs(change)
  if (cents === 0) return 0
  return (direction === 'up' ? change > 0 : change < 0) ? cents : -cents
}

/** Signed USD return on the invested amount, or one asset unit for manual trades. */
export function profit(trade: Trade, price: number) {
  return profitCents(trade, price) / 100
}

function settle(active: Trade, closePrice: number, balanceCents: number) {
  const returned = active.order ? active.order.amountCents + profitCents(active, closePrice) : 0
  return {
    active: null,
    closed: { ...active, closePrice },
    balanceCents: balanceCents + returned,
  }
}

/** Open one position with open(direction, order). Omit order for manual close only. */
export const useTerminal = create<Terminal>((set) => ({
  asset: 'BTCUSD',
  balanceCents: INITIAL_BALANCE_CENTS,
  resetBalance: () => set((s) => (s.active ? s : { balanceCents: INITIAL_BALANCE_CENTS })),
  markets: {
    BTCUSD: { ticks: createHistory('BTCUSD'), seed: 72941 },
    ETHUSD: { ticks: createHistory('ETHUSD'), seed: 31337 },
  },
  active: null,
  closed: null,
  select: (asset) => set((s) => (s.active || s.asset === asset ? s : { asset, closed: null })),
  tick: () =>
    set(({ markets, active, asset, balanceCents }) => {
      const now = Date.now()
      const next = {
        BTCUSD: advance(markets.BTCUSD, 'BTCUSD', now),
        ETHUSD: advance(markets.ETHUSD, 'ETHUSD', now),
      }
      const update = { markets: next }
      if (active?.order && now >= active.order.expiresAt) {
        return { ...update, ...settle(active, quote({ markets: next, asset }), balanceCents) }
      }
      return update
    }),
  open: (direction, order) =>
    set((s) => {
      if (s.active) return s
      if (
        order &&
        (!validAmount(order.amountCents, s.balanceCents) || !DURATIONS.includes(order.duration))
      )
        return s
      const active: Trade = { direction, openPrice: quote(s) }
      if (order) active.order = { ...order, expiresAt: Date.now() + order.duration * 1000 }
      return { active, closed: null, balanceCents: s.balanceCents - (order?.amountCents ?? 0) }
    }),
  close: () => set((s) => (s.active ? settle(s.active, quote(s), s.balanceCents) : s)),
}))
