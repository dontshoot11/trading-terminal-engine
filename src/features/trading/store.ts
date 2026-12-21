import { create } from 'zustand'
import type { AssetId, Direction, Tick, Trade } from '../../shared/types'
import { createHistory, createNextTick } from './ticks'

interface Market {
  ticks: Tick[]
  seed: number
}

interface Terminal {
  asset: AssetId
  markets: Record<AssetId, Market>
  active: Trade | null
  closed: (Trade & { closePrice: number }) | null
  select: (asset: AssetId) => void
  tick: () => void
  open: (direction: Direction) => void
  close: () => void
}

function advance({ ticks, seed }: Market, asset: AssetId, now: number): Market {
  const last = ticks.at(-1)!
  const next = createNextTick(asset, last, seed, now)
  if (next.tick.time < last.time) return { ticks, seed }
  const previous = next.tick.time === last.time ? ticks.slice(0, -1) : ticks.slice(-119)
  return { ticks: [...previous, next.tick], seed: next.seed }
}

export const quote = (state: Terminal) => state.markets[state.asset].ticks.at(-1)!.value

/** Price difference for one simulated unit, signed for the open direction. */
export function profit({ direction, openPrice }: Trade, price: number) {
  const cents = Math.round(price * 100) - Math.round(openPrice * 100)
  if (cents === 0) return 0
  return (direction === 'up' ? cents : -cents) / 100
}

/** One manual position at a time. Both markets keep updating while a position is open. */
export const useTerminal = create<Terminal>((set) => ({
  asset: 'BTCUSD',
  markets: {
    BTCUSD: { ticks: createHistory('BTCUSD'), seed: 72941 },
    ETHUSD: { ticks: createHistory('ETHUSD'), seed: 31337 },
  },
  active: null,
  closed: null,
  select: (asset) => set((s) => (s.active || s.asset === asset ? s : { asset, closed: null })),
  tick: () =>
    set(({ markets }) => {
      const now = Date.now()
      return {
        markets: {
          BTCUSD: advance(markets.BTCUSD, 'BTCUSD', now),
          ETHUSD: advance(markets.ETHUSD, 'ETHUSD', now),
        },
      }
    }),
  open: (direction) =>
    set((s) =>
      s.active
        ? s
        : {
            active: { direction, openPrice: quote(s) },
            closed: null,
          },
    ),
  close: () =>
    set((s) =>
      s.active
        ? {
            active: null,
            closed: { ...s.active, closePrice: quote(s) },
          }
        : s,
    ),
}))
