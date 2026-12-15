import { useContext } from 'react'
import { CurrencyContext } from '../context/currencyContextObject.jsx'

const useCurrency = () => {
  const context = useContext(CurrencyContext)
  if (!context) throw new Error('useCurrency debe usarse dentro de CurrencyProvider.')
  return context
}

export { useCurrency }
