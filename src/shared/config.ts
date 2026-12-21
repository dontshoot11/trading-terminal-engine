import type { Asset, AssetId } from './types'

export const TICK_INTERVAL_MS = 500
export const DURATIONS = [5, 10] as const
export const MIN_CENTS = 1_000
export const INITIAL_BALANCE_CENTS = 1_000_000
export const STEP_CENTS = 1_000

export const ASSETS: Record<AssetId, Asset> = {
  BTCUSD: {
    id: 'BTCUSD',
    symbol: 'BTC/USD',
    name: 'Bitcoin',
    startPrice: 67_420,
    volatility: 0.00055,
    decimals: 2,
  },
  ETHUSD: {
    id: 'ETHUSD',
    symbol: 'ETH/USD',
    name: 'Ethereum',
    startPrice: 3_486,
    volatility: 0.0008,
    decimals: 2,
  },
}
