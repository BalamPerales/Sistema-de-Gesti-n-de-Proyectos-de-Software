import { AuthProvider } from './context/AuthContext.jsx'
import { CurrencyProvider } from './context/CurrencyContext.jsx'
import { AppRouter } from './router/AppRouter.jsx'

const App = () => (
  <AuthProvider>
    <CurrencyProvider>
      <AppRouter />
    </CurrencyProvider>
  </AuthProvider>
)

export default App
