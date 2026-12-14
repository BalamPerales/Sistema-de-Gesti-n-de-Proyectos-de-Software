import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { clienteHttp } from '../context/servicios/clienteHttp.js'

const RecuperarContrasena = () => {
  const [mensaje, setMensaje] = useState('')
  const [errorFormulario, setErrorFormulario] = useState('')
  const [enviando, setEnviando] = useState(false)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ defaultValues: { email: '' } })

  const enviarSolicitud = async (valores) => {
    setErrorFormulario('')
    setMensaje('')
    setEnviando(true)

    try {
      const respuesta = await clienteHttp.post('/forgot-password', { email: valores.email })
      setMensaje(
        respuesta?.message
          ?? 'Si la cuenta existe, recibirás instrucciones para restablecer tu contraseña.',
      )
    } catch (error) {
      setErrorFormulario(error.message || 'No se pudo enviar la solicitud. Intenta más tarde.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <main className="nice-auth-shell">
      <div className="nice-auth-split">
        <section className="nice-auth-form-side">
          <Link aria-label="Volver a iniciar sesión" className="nice-auth-brand" to="/iniciar-sesion">
            <span aria-hidden="true" className="brand-mark">
              <svg fill="none" height="22" viewBox="0 0 24 24" width="22">
                <path
                  d="M12 3a9 9 0 1 0 9 9h-7.2a1.8 1.8 0 0 1-1.8-1.8V3Z"
                  fill="#A8F046"
                />
                <circle cx="17.5" cy="6.5" fill="#FFFFFF" r="2.3" />
              </svg>
            </span>
            <span className="brand-copy">
              <strong>SGP<span>Gestión</span></strong>
              <small>CONTROL DE PROYECTOS</small>
            </span>
          </Link>

          <div className="nice-auth-header">
            <h1>Recuperar contraseña</h1>
            <p>
              Escribe el correo asociado a tu cuenta y te enviaremos las instrucciones para recuperar el acceso.
            </p>
          </div>

          <form className="nice-auth-form" noValidate onSubmit={handleSubmit(enviarSolicitud)}>
            <div className="nice-field">
              <label htmlFor="recuperar-correo">Correo electrónico</label>
              <div className={`nice-input-box${errors.email ? ' nice-input-box--error' : ''}`}>
                <i aria-hidden="true" className="fa-regular fa-envelope" />
                <input
                  autoComplete="email"
                  id="recuperar-correo"
                  placeholder="nombre@empresa.com"
                  type="email"
                  {...register('email', {
                    required: 'El correo electrónico es obligatorio',
                    pattern: {
                      value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                      message: 'Ingresa un correo electrónico válido',
                    },
                  })}
                />
              </div>
              {errors.email && <small className="nice-field-error">{errors.email.message}</small>}
            </div>

            {errorFormulario && <div className="form-alert" role="alert">{errorFormulario}</div>}
            {mensaje && <div className="form-success" role="status">{mensaje}</div>}

            <button className="nice-lime-submit" disabled={enviando} type="submit">
              <i aria-hidden="true" className="fa-solid fa-paper-plane" />
              {enviando ? 'Enviando…' : 'Enviar instrucciones'}
            </button>
          </form>

          <p className="nice-auth-footer-text">
            <Link to="/iniciar-sesion">← Volver a Iniciar Sesión</Link>
          </p>
        </section>

        <aside aria-hidden="true" className="nice-auth-showcase">
          <div className="nice-showcase-grid" />
          <div className="nice-showcase-content">
            <span className="nice-showcase-badge">
              <i className="fa-solid fa-shield-halved" /> Acceso Seguro
            </span>
            <h2>Retoma el control de tus proyectos</h2>
            <p>Tu equipo, entregables y métricas financieras continúan sincronizados y protegidos.</p>
          </div>
        </aside>
      </div>
    </main>
  )
}

export { RecuperarContrasena }
export default RecuperarContrasena
