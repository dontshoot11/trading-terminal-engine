import type { DURATIONS } from './config'

export type AssetId = 'BTCUSD' | 'ETHUSD'
export type Direction = 'up' | 'down'

export interface Tick {
  time: number
  value: number
}

export interface Asset {
  id: AssetId
  symbol: string
  name: string
  startPrice: number
  volatility: number
  decimals: number
}

export interface Order {
  amountCents: number
  duration: (typeof DURATIONS)[number]
}

export interface Trade {
  direction: Direction
  openPrice: number
  order?: Order & { expiresAt: number }
}
