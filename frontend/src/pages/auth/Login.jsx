import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Swal from 'sweetalert2'
import { httpClient } from '../../api/httpClient.js'
import { useAuth } from '../../hooks/useAuth.js'
import { useForm } from '../../hooks/useForm.js'
import { getRoleHomePath, roleLabels } from '../../constants/roles.js'
import 'bootstrap/dist/css/bootstrap.min.css'
import '@fortawesome/fontawesome-free/css/all.min.css'
import '../../styles/global.css'
import '../../styles/auth.css'

const Login = () => {
  const { login, isLoading } = useAuth()
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)
  const { values, errors, handleChange, validate } = useForm(
    { email: '', password: '' },
    {
      email: { required: true, minLength: 3 },
      password: { required: true },
    },
  )

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (!validate()) {
      await Swal.fire({
        icon: 'warning',
        title: 'Datos incompletos',
        text: 'Ingresa tu correo o usuario y contraseña para continuar.',
        confirmButtonText: 'Entendido',
      })
      return
    }

    try {
      const account = await login(values)

      await Swal.fire({
        icon: 'success',
        title: account.isDevelopmentFallback ? 'Acceso de desarrollo' : 'Bienvenido',
        text: roleLabels[account.role],
        timer: 1100,
        showConfirmButton: false,
      })

      navigate(getRoleHomePath(account.role), { replace: true })
    } catch (error) {
      await Swal.fire({
        icon: 'error',
        title: 'No se pudo iniciar sesión',
        text: error.message || 'Verifica tus credenciales e intenta de nuevo.',
        confirmButtonText: 'Aceptar',
      })
    }
  }

  const handlePasswordRecovery = async () => {
    const result = await Swal.fire({
      title: 'Recuperar Contraseña',
      text: 'Ingresa el correo asociado a tu cuenta.',
      input: 'email',
      inputPlaceholder: 'nombre@empresa.com',
      inputAttributes: {
        autocapitalize: 'off',
        autocorrect: 'off',
      },
      showCancelButton: true,
      confirmButtonText: 'Enviar instrucciones',
      cancelButtonText: 'Cancelar',
      showLoaderOnConfirm: true,
      preConfirm: async (email) => {
        try {
          const response = await httpClient.post('/forgot-password', { email })
          return response?.message ?? 'Si la cuenta existe, recibirás instrucciones para recuperar tu contraseña.'
        } catch (error) {
          Swal.showValidationMessage(error.message || 'No se pudo enviar la solicitud.')
          return false
        }
      },
      allowOutsideClick: () => !Swal.isLoading(),
    })

    if (result.isConfirmed) {
      await Swal.fire({
        icon: 'success',
        title: 'Solicitud enviada',
        text: result.value,
        confirmButtonText: 'Aceptar',
      })
    }
  }

  return (
    <main className="login-page min-vh-100 d-flex align-items-center justify-content-center">
      <section className="auth-card card shadow-sm border">
        <div className="login-logo-circle" aria-hidden="true">
          <i className="fa-solid fa-diagram-project" />
        </div>

        <h1 className="login-title">Iniciar Sesión</h1>

        <form className="login-form" onSubmit={handleSubmit} noValidate>
          <div>
            <label className="form-label" htmlFor="login-email">Correo o usuario</label>
            <div className="input-group">
              <span className="input-group-text">
                <i aria-hidden="true" className="fa-solid fa-user" />
              </span>
              <input
                autoComplete="username"
                className={`form-control${errors.email ? ' is-invalid' : ''}`}
                id="login-email"
                name="email"
                onChange={handleChange}
                placeholder="nombre@empresa.com"
                value={values.email}
              />
            </div>
            {errors.email && <div className="invalid-feedback d-block">{errors.email}</div>}
          </div>

          <div>
            <label className="form-label" htmlFor="login-password">Contraseña</label>
            <div className="input-group">
              <span className="input-group-text">
                <i aria-hidden="true" className="fa-solid fa-lock" />
              </span>
              <input
                autoComplete="current-password"
                className={`form-control${errors.password ? ' is-invalid' : ''}`}
                id="login-password"
                name="password"
                onChange={handleChange}
                placeholder="Ingresa tu contraseña"
                type={showPassword ? 'text' : 'password'}
                value={values.password}
              />
              <button
                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                className="btn btn-outline-secondary password-toggle"
                onClick={() => setShowPassword((visible) => !visible)}
                type="button"
              >
                <i className={`fa-solid ${showPassword ? 'fa-eye-slash' : 'fa-eye'}`} />
              </button>
            </div>
            {errors.password && <div className="invalid-feedback d-block">{errors.password}</div>}
          </div>

          <button className="btn btn-primary w-100 fw-semibold login-submit" disabled={isLoading} type="submit">
            {isLoading ? 'Verificando…' : 'Iniciar Sesión'}
          </button>
        </form>

        <button className="btn btn-link recovery-link" onClick={handlePasswordRecovery} type="button">
          Recuperar Contraseña
        </button>
      </section>
    </main>
  )
}

export { Login }
