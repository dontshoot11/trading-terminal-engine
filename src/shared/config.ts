import type { Asset, AssetId } from './types'

export const ASSETS: Record<AssetId, Asset> = {
  BTCUSD: {
    id: 'BTCUSD',
    symbol: 'BTC/USD',
    startPrice: 67_420,
    volatility: 0.00055,
    decimals: 2,
  },
  ETHUSD: {
    id: 'ETHUSD',
    symbol: 'ETH/USD',
    startPrice: 3_486,
    volatility: 0.0008,
    decimals: 2,
  },
}
