import { useEffect, useState } from 'react'
import { CurrencyContext } from './currencyContextObject.jsx'

const exchangeRates = {
  MXN: 1,
  USD: 0.058,
  EUR: 0.054,
}

const currencyNames = {
  MXN: 'Peso mexicano',
  USD: 'Dólar estadounidense',
  EUR: 'Euro',
}

const CurrencyProvider = ({ children }) => {
  const [currency, setCurrency] = useState(() => {
    const storedCurrency = window.sessionStorage.getItem('sgp-currency')
    return exchangeRates[storedCurrency] ? storedCurrency : 'MXN'
  })

  useEffect(() => {
    window.sessionStorage.setItem('sgp-currency', currency)
  }, [currency])

  const convertAmount = (amount, fromCurrency = 'MXN') => {
    const value = Number(amount)
    if (!Number.isFinite(value)) return 0

    const amountInMxn = fromCurrency === 'MXN'
      ? value
      : value / (exchangeRates[fromCurrency] ?? 1)

    return amountInMxn * exchangeRates[currency]
  }

  const formatCurrency = (amount, fromCurrency = 'MXN') => {
    const locale = currency === 'USD' ? 'en-US' : 'es-MX'

    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(convertAmount(amount, fromCurrency))
  }

  return (
    <CurrencyContext.Provider
      value={{
        currency,
        setCurrency,
        currencies: Object.keys(currencyNames),
        currencyNames,
        convertAmount,
        formatCurrency,
      }}
    >
      {children}
    </CurrencyContext.Provider>
  )
}

export { CurrencyProvider }
