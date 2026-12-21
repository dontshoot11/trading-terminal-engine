import { useEffect, useRef } from 'react'
import { Minus, TrendingDown, TrendingUp, X } from 'lucide-react'
import { ASSETS } from '../../shared/config'
import { money, signed } from '../../shared/format'
import { profit, useTerminal } from './store'

/** Show each settled position once. Dismissing the dialog keeps the sidebar result. */
export function TradeResultModal() {
  const closed = useTerminal((s) => s.closed)
  const asset = useTerminal((s) => s.asset)
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const modal = dialog.current
    if (!modal || !closed) return
    modal.showModal()
    return () => modal.close()
  }, [closed])

  if (!closed) return null

  const result = profit(closed, closed.closePrice)
  const Icon = result > 0 ? TrendingUp : result < 0 ? TrendingDown : Minus

  return (
    <dialog
      className="result-modal"
      data-sign={Math.sign(result)}
      ref={dialog}
      aria-labelledby="result-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close()
      }}
    >
      <form method="dialog" className="result-content">
        <button className="result-dismiss" aria-label="Закрыть результат">
          <X size={19} aria-hidden />
        </button>
        <div className="result-icon">
          <Icon aria-hidden />
        </div>
        <h2 className="result-title" id="result-title">
          {result > 0 ? 'Прибыль' : result < 0 ? 'Убыток' : 'Нулевой результат'}
        </h2>
        <strong className="result-net">{signed.format(result)}</strong>
        <dl className="result-figures">
          <div className="figure">
            <dt>Инструмент</dt>
            <dd className="figure-value">
              {ASSETS[asset].symbol} · {closed.direction === 'up' ? 'Выше' : 'Ниже'}
            </dd>
          </div>
          {closed.order && (
            <div className="figure">
              <dt>Сумма</dt>
              <dd className="figure-value">{money.format(closed.order.amountCents / 100)}</dd>
            </div>
          )}
          <div className="figure">
            <dt>Цена открытия</dt>
            <dd className="figure-value">{money.format(closed.openPrice)}</dd>
          </div>
          <div className="figure">
            <dt>Цена закрытия</dt>
            <dd className="figure-value">{money.format(closed.closePrice)}</dd>
          </div>
        </dl>
        <button className="action result-continue" autoFocus>
          Вернуться к торгам
        </button>
      </form>
    </dialog>
  )
}
