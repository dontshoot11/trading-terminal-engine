/**
 * Live candlestick chart for dataset ticks and the active simulation entry line.
 * Render with a tick history and the selected asset's active trade, if any.
 */
import { useEffect, useRef } from 'react'
import {
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  LineStyle,
  createChart,
  type IChartApi,
  type ISeriesApi,
  type UTCTimestamp,
} from 'lightweight-charts'
import { TICK_INTERVAL_MS } from '../../shared/config'
import type { Tick, Trade } from '../../shared/types'

interface PriceChartProps {
  ticks: Tick[]
  activeTrade: Trade | null
}

export function PriceChart({ ticks, activeTrade }: PriceChartProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const previousTicks = useRef<Tick[]>([])
  const displayedPrice = useRef(0)
  const chartRef = useRef<IChartApi | null>(null)
  const seriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null)

  useEffect(() => {
    if (!containerRef.current) return
    const chart = createChart(containerRef.current, {
      autoSize: true,
      localization: {
        locale: 'ru-RU',
        priceFormatter: new Intl.NumberFormat('ru-RU', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
          useGrouping: false,
        }).format,
      },
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: '#66718a',
        fontFamily: 'Inter, system-ui, sans-serif',
      },
      grid: {
        vertLines: { color: 'rgba(255,255,255,.035)' },
        horzLines: { color: 'rgba(255,255,255,.035)' },
      },
      crosshair: { mode: CrosshairMode.Normal },
      rightPriceScale: { borderVisible: false },
      timeScale: { borderVisible: false, timeVisible: true, secondsVisible: true },
    })
    const series = chart.addSeries(CandlestickSeries, {
      upColor: '#28c76f',
      downColor: '#ff5869',
      borderUpColor: '#28c76f',
      borderDownColor: '#ff5869',
      wickUpColor: '#28c76f',
      wickDownColor: '#ff5869',
      priceLineVisible: true,
      lastValueVisible: true,
    })
    chartRef.current = chart
    seriesRef.current = series
    return () => {
      seriesRef.current = null
      previousTicks.current = []
      chart.remove()
    }
  }, [])

  useEffect(() => {
    const series = seriesRef.current
    if (!series) return
    const candle = (tick: Tick, index: number, close: number) => {
      const open = index === 0 ? tick.value : ticks[index - 1].value
      const body = Math.abs(close - open)
      const wick = Math.max(body * 0.45, close * 0.00008)
      const variation = 0.75 + (index % 4) * 0.12
      return {
        time: tick.time as UTCTimestamp,
        open,
        high: Math.max(open, close) + wick * variation,
        low: Math.min(open, close) - wick * (1.3 - variation / 2),
        close,
      }
    }
    const last = ticks.at(-1)!
    const previous = previousTicks.current
    previousTicks.current = ticks
    // Older tick objects are shared only within the same instrument.
    const replacing = ticks.length > 1 && ticks.at(-2) === previous.at(-2)
    const appending = ticks.at(-2) === previous.at(-1) && previous.length > 0
    const animate =
      (replacing || appending) && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const startPrice = animate
      ? replacing
        ? displayedPrice.current
        : ticks.at(-2)!.value
      : last.value
    displayedPrice.current = startPrice
    if (!replacing) {
      series.setData(
        ticks.map((tick, i) => candle(tick, i, tick === last ? startPrice : tick.value)),
      )
      chartRef.current?.timeScale().fitContent()
    }
    if (startPrice === last.value) {
      if (replacing) series.update(candle(last, ticks.length - 1, last.value))
      return
    }

    const start = performance.now()
    let frame: number
    const draw = (time: number) => {
      const progress = Math.min(1, Math.max(0, (time - start) / TICK_INTERVAL_MS))
      const close = startPrice + (last.value - startPrice) * progress
      displayedPrice.current = close
      series.update(candle(last, ticks.length - 1, close))
      if (progress < 1) frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [ticks])
  useEffect(() => {
    const series = seriesRef.current
    if (!series || !activeTrade) return
    const entryLine = series.createPriceLine({
      price: activeTrade.openPrice,
      color: '#ffd166',
      lineWidth: 1,
      lineStyle: LineStyle.Dashed,
      axisLabelVisible: true,
      title: 'Вход',
    })
    return () => {
      if (seriesRef.current === series) series.removePriceLine(entryLine)
    }
  }, [activeTrade])

  return <div ref={containerRef} className="price-chart" aria-label="График цены" />
}
