const usd = { style: 'currency', currency: 'USD', useGrouping: true } as const

export const money = new Intl.NumberFormat('ru-RU', usd)
export const signed = new Intl.NumberFormat('ru-RU', { ...usd, signDisplay: 'exceptZero' })
