import { useEffect, useState } from 'react'
import {
  ArrowDownRight,
  ArrowUpRight,
  CircleDollarSign,
  Clock3,
  Minus,
  Plus,
  Wallet,
  X,
} from 'lucide-react'
import { ASSETS, DURATIONS, MIN_CENTS, STEP_CENTS } from '../../shared/config'
import { money, signed } from '../../shared/format'
import type { Order, Trade } from '../../shared/types'
import { parseAmount, profit, quote, useTerminal, validAmount } from './store'

function Countdown({ order }: { order: NonNullable<Trade['order']> }) {
  const close = useTerminal((s) => s.close)
  const total = order.duration * 1000
  const [remaining, setRemaining] = useState(total)

  useEffect(() => {
    let frame: number
    const update = () => {
      const left = Math.max(0, order.expiresAt - Date.now())
      setRemaining(left)
      if (left > 0) frame = requestAnimationFrame(update)
    }
    frame = requestAnimationFrame(update)
    const timeout = window.setTimeout(close, Math.max(0, order.expiresAt - Date.now()))
    return () => {
      cancelAnimationFrame(frame)
      window.clearTimeout(timeout)
    }
  }, [order, close])

  return (
    <div
      className="countdown-ring"
      role="timer"
      aria-label="До закрытия"
      style={{ '--progress': remaining / total } as React.CSSProperties}
    >
      <strong className="seconds">{(remaining / 1000).toFixed(1).replace('.', ',')}</strong>
      сек
    </div>
  )
}

/** Enter a USD amount and duration, then follow the open or last settled position. */
export function TradeControls() {
  const state = useTerminal()
  const { asset, active, closed, open, close, balanceCents } = state
  const [amount, setAmount] = useState('100')
  const [duration, setDuration] = useState<Order['duration']>(5)
  const amountCents = parseAmount(amount)
  const invalid = !validAmount(amountCents, balanceCents)
  const step = (delta: number) => {
    const cents = Math.max(MIN_CENTS, Math.min(balanceCents, amountCents + delta))
    setAmount(String(cents / 100))
  }

  const trade = active ?? closed
  const result = trade && profit(trade, closed?.closePrice ?? quote(state))

  return (
    <aside className="trade-panel" aria-label="Сделка">
      <div className="panel-heading">
        <div>
          <div className="eyebrow">{active ? 'Открытая сделка' : 'Новая сделка'}</div>
          <h2 className="panel-title">{active ? ASSETS[asset].symbol : 'Ваш прогноз'}</h2>
        </div>
        <CircleDollarSign size={20} aria-hidden />
      </div>

      {active ? (
        <>
          {active.order && <Countdown order={active.order} />}
          <button className="action close" onClick={close}>
            Закрыть сделку <X size={19} aria-hidden />
          </button>
        </>
      ) : (
        <>
          <div className="amount-field">
            <label className="field">
              Сумма сделки
              <span className="amount-input">
                <span aria-hidden>$</span>
                <input
                  className="amount-value"
                  inputMode="decimal"
                  maxLength={12}
                  value={amount}
                  aria-invalid={invalid}
                  aria-describedby={invalid ? 'amount-error' : undefined}
                  onChange={(event) => setAmount(event.target.value)}
                />
              </span>
            </label>
            {invalid && (
              <div className="amount-error" id="amount-error" role="alert">
                {balanceCents < MIN_CENTS
                  ? 'Недостаточно средств. Сбросьте демо-баланс.'
                  : `От ${money.format(MIN_CENTS / 100)} до ${money.format(balanceCents / 100)}, до двух знаков после запятой`}
              </div>
            )}
            <div className="amount-stepper">
              <button
                className="step"
                aria-label="Уменьшить сумму на 10 долларов"
                disabled={balanceCents < MIN_CENTS || amountCents === MIN_CENTS}
                onClick={() => step(-STEP_CENTS)}
              >
                <Minus size={17} aria-hidden />
              </button>
              <button
                className="step"
                aria-label="Увеличить сумму на 10 долларов"
                disabled={balanceCents < MIN_CENTS || amountCents === balanceCents}
                onClick={() => step(STEP_CENTS)}
              >
                <Plus size={17} aria-hidden />
              </button>
            </div>
          </div>
          <fieldset className="duration-picker">
            <legend className="field">Длительность сделки</legend>
            {DURATIONS.map((seconds) => (
              <button
                key={seconds}
                className="duration"
                aria-pressed={duration === seconds}
                onClick={() => setDuration(seconds)}
              >
                <Clock3 size={15} aria-hidden /> {seconds} с
              </button>
            ))}
          </fieldset>
          <div className="actions">
            <button
              className="action up"
              disabled={invalid}
              onClick={() => open('up', { amountCents, duration })}
            >
              Выше <ArrowUpRight size={19} aria-hidden />
            </button>
            <button
              className="action down"
              disabled={invalid}
              onClick={() => open('down', { amountCents, duration })}
            >
              Ниже <ArrowDownRight size={19} aria-hidden />
            </button>
          </div>
        </>
      )}

      {trade && result !== null && (
        <div className="position" role="status">
          <div className="position-heading">
            {active ? 'Открыта' : 'Закрыта'} · {trade.direction === 'up' ? 'Выше' : 'Ниже'}
            <strong className="profit" data-sign={Math.sign(result)}>
              {signed.format(result)}
            </strong>
          </div>
          {trade.order && (
            <div>
              {money.format(trade.order.amountCents / 100)} · {trade.order.duration} сек
            </div>
          )}
          <div>
            {active && 'Вход · '}
            {money.format(trade.openPrice)}
            {closed && ' → ' + money.format(closed.closePrice)}
          </div>
        </div>
      )}
      <div className="balance-line">
        <Wallet size={16} aria-hidden />
        Демо-баланс
        <strong className="balance-value">{money.format(balanceCents / 100)}</strong>
      </div>
    </aside>
  )
}
