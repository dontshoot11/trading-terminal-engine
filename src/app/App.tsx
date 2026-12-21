import { useEffect } from 'react'
import { ArrowDownRight, ArrowUpRight, Bitcoin, RotateCcw } from 'lucide-react'
import { ASSETS, TICK_INTERVAL_MS } from '../shared/config'
import { money } from '../shared/format'
import { PriceChart } from '../features/trading/PriceChart'
import { TradeControls } from '../features/trading/TradeControls'
import { TradeResultModal } from '../features/trading/TradeResultModal'
import { useTerminal } from '../features/trading/store'
import { marketStats } from '../features/trading/ticks'

export function App() {
  const { asset, markets, active, select, tick, balanceCents, resetBalance } = useTerminal()
  useEffect(() => {
    const timer = window.setInterval(tick, TICK_INTERVAL_MS)
    return () => window.clearInterval(timer)
  }, [tick])

  const ticks = markets[asset].ticks
  const { current, change, high, low } = marketStats(ticks)
  const ChangeIcon = change >= 0 ? ArrowUpRight : ArrowDownRight

  return (
    <main className="terminal">
      <header className="toolbar">
        <span className="topbar-title">Демо-терминал</span>
        <div className="account">
          <div className="balance">
            <strong className="balance-amount">{money.format(balanceCents / 100)}</strong>
            <span className="balance-label">Демо-счёт</span>
          </div>
          <button
            className="reset"
            aria-label="Сбросить баланс"
            title={active ? 'Дождитесь закрытия сделки' : 'Сбросить баланс'}
            disabled={!!active}
            onClick={resetBalance}
          >
            <RotateCcw size={16} aria-hidden />
          </button>
        </div>
      </header>
      <section className="market" aria-label="Рынок">
        <div className="market-header">
          <div className="markets" role="group" aria-label="Инструмент">
            {Object.values(ASSETS).map(({ id, symbol, name }) => (
              <button
                key={id}
                className="asset"
                aria-pressed={id === asset}
                disabled={!!active && asset !== id}
                onClick={() => select(id)}
              >
                {id === 'BTCUSD' ? (
                  <Bitcoin size={19} aria-hidden />
                ) : (
                  <span className="eth-mark" aria-hidden>
                    ◆
                  </span>
                )}
                <span className="asset-info">
                  <strong className="asset-symbol">{symbol}</strong>
                  <small className="asset-name">{name}</small>
                </span>
              </button>
            ))}
          </div>
          <span className="market-status">Симуляция идёт</span>
        </div>
        <div className="quote-row">
          <div>
            <div className="eyebrow">Текущая цена</div>
            <strong className="current-price">{money.format(current)}</strong>
            <span className="price-change" data-positive={change >= 0}>
              <ChangeIcon size={15} aria-label={change >= 0 ? 'Рост' : 'Снижение'} />
              {Math.abs(change).toFixed(2).replace('.', ',')}%
            </span>
          </div>
          <dl className="market-stats">
            <div>
              <dt>Макс.</dt>
              <dd className="stat-value">{money.format(high)}</dd>
            </div>
            <div>
              <dt>Мин.</dt>
              <dd className="stat-value">{money.format(low)}</dd>
            </div>
          </dl>
        </div>
        <PriceChart ticks={ticks} activeTrade={active} />
      </section>
      <TradeControls />
      <TradeResultModal />
    </main>
  )
}
