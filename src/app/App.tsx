import { useEffect } from 'react'
import { ArrowDownRight, ArrowUpRight, Bitcoin, X } from 'lucide-react'
import { ASSETS } from '../shared/config'
import { PriceChart } from '../features/trading/PriceChart'
import { profit, quote, useTerminal } from '../features/trading/store'

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const signed = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  signDisplay: 'exceptZero',
})

export function App() {
  const state = useTerminal()
  const { asset, markets, active, closed, open, close, select, tick } = state
  useEffect(() => {
    const timer = window.setInterval(tick, 500)
    return () => window.clearInterval(timer)
  }, [tick])

  const price = quote(state)
  const trade = active ?? closed
  const result = trade && profit(trade, closed?.closePrice ?? price)
  return (
    <main className="terminal">
      <header className="toolbar">
        <div className="markets" role="group" aria-label="Инструмент">
          {Object.values(ASSETS).map(({ id, symbol }) => (
            <button
              key={id}
              className="asset"
              aria-pressed={id === asset}
              disabled={!!active && asset !== id}
              onClick={() => select(id)}
            >
              {id === 'BTCUSD' ? <Bitcoin size={19} aria-hidden /> : <span aria-hidden>◆</span>}
              {symbol}
            </button>
          ))}
        </div>
        <strong className="quote">{money.format(price)}</strong>
        <span className="demo">Демо</span>
      </header>
      <PriceChart ticks={markets[asset].ticks} activeTrade={active} />
      <section className="order" aria-label="Сделка">
        <div className="position">
          {trade && result !== null ? (
            <>
              <span className="details">
                {closed ? 'Закрыта' : 'Открыта'} · {trade.direction === 'up' ? 'Выше' : 'Ниже'}
                {' · '}
                {money.format(trade.openPrice)}
                {closed && ' → ' + money.format(closed.closePrice)}
              </span>
              <strong className="profit" data-sign={Math.sign(result)}>
                {signed.format(result)}
              </strong>
            </>
          ) : (
            <span className="details">Нет открытых сделок</span>
          )}
        </div>
        <div className="actions">
          {active ? (
            <button className="action close" onClick={close}>
              <X aria-hidden />
              Закрыть сделку
            </button>
          ) : (
            <>
              <button className="action up" onClick={() => open('up')}>
                <ArrowUpRight aria-hidden />
                Выше
              </button>
              <button className="action down" onClick={() => open('down')}>
                <ArrowDownRight aria-hidden />
                Ниже
              </button>
            </>
          )}
        </div>
      </section>
    </main>
  )
}
