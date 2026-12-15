import { AuthProvider } from './context/AuthContext.jsx'
import { CurrencyProvider } from './context/CurrencyContext.jsx'
import { AppRouter } from './router/AppRouter.jsx'

const App = () => (
  <AuthProvider>
    <CurrencyProvider>
      <div className="app-root" data-bs-theme="light">
        <AppRouter />
      </div>
    </CurrencyProvider>
  </AuthProvider>
)

export default App
