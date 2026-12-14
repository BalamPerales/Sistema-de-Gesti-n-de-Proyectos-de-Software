import { useContext, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import Swal from 'sweetalert2'
import Contexto from '../context/Contexto.jsx'
import { clienteHttp } from '../context/servicios/clienteHttp.js'
import { etiquetasRol, obtenerRutaInicioRol } from '../context/servicios/roles.js'

const cuentasDemostracion = [
  { etiqueta: 'Administrador', correo: 'admin@sgp.mx' },
  { etiqueta: 'Gerente (PM)', correo: 'pm@sgp.mx' },
  { etiqueta: 'Colaborador', correo: 'colab@sgp.mx' },
  { etiqueta: 'Cliente', correo: 'cliente@sgp.mx' },
]

const InicioSesion = () => {
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm({
    defaultValues: {
      email: '',
      password: '',
      recordarme: true,
    },
  })
  const { iniciarSesion, cargando } = useContext(Contexto)
  const navegacion = useNavigate()
  const [mostrarContrasena, setMostrarContrasena] = useState(false)

  const validacion = {
    email: {
      required: 'El correo o usuario es obligatorio',
      minLength: { value: 3, message: 'Escribe al menos 3 caracteres' },
    },
    password: {
      required: 'La contraseña es obligatoria',
    },
  }

  const enviarFormulario = async (datos) => {
    try {
      const cuenta = await iniciarSesion({ email: datos.email, password: datos.password })

      await Swal.fire({
        icon: 'success',
        title: cuenta.esRespaldoDesarrollo ? '¡Acceso de Desarrollo!' : '¡Acceso Correcto!',
        text: `Bienvenido · ${etiquetasRol[cuenta.rol] ?? 'Panel SGP'}`,
        timer: 1200,
        showConfirmButton: false,
      })

      navegacion(obtenerRutaInicioRol(cuenta.rol), { replace: true })
    } catch (error) {
      await Swal.fire({
        icon: 'error',
        title: 'No se pudo iniciar sesión',
        text: error.message || 'Verifica tus credenciales e intenta de nuevo.',
        confirmButtonText: 'Aceptar',
        confirmButtonColor: '#073B27',
      })
    }
  }

  const recuperarContrasenaModal = async () => {
    const resultado = await Swal.fire({
      title: 'Recuperar Contraseña',
      text: 'Ingresa el correo asociado a tu cuenta.',
      input: 'email',
      inputPlaceholder: 'nombre@empresa.com',
      showCancelButton: true,
      confirmButtonText: 'Enviar instrucciones',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#073B27',
      showLoaderOnConfirm: true,
      preConfirm: async (correo) => {
        try {
          const respuesta = await clienteHttp.post('/forgot-password', { email: correo })
          return respuesta?.message ?? 'Si la cuenta existe, recibirás instrucciones para recuperar tu contraseña.'
        } catch (error) {
          Swal.showValidationMessage(error.message || 'No se pudo enviar la solicitud.')
          return false
        }
      },
      allowOutsideClick: () => !Swal.isLoading(),
    })

    if (resultado.isConfirmed) {
      await Swal.fire({
        icon: 'success',
        title: 'Solicitud enviada',
        text: resultado.value,
        confirmButtonText: 'Aceptar',
        confirmButtonColor: '#073B27',
      })
    }
  }

  const rellenarRolDemo = (correo) => {
    setValue('email', correo, { shouldValidate: true })
    setValue('password', 'demo1234', { shouldValidate: true })
  }

  return (
    <main className="nice-auth-shell">
      <div className="nice-auth-split">
        <section className="nice-auth-form-side">
          <div className="nice-auth-brand">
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
          </div>

          <div className="nice-auth-header">
            <h1>Bienvenido a SGP</h1>
            <p>Panel ejecutivo para seguimiento y control económico de proyectos</p>
          </div>

          {import.meta.env.DEV && (
            <div aria-label="Accesos rápidos de demostración" className="nice-demo-pills">
              <span>Acceso rápido:</span>
              {cuentasDemostracion.map((demo) => (
                <button
                  className="nice-demo-pill"
                  key={demo.correo}
                  onClick={() => rellenarRolDemo(demo.correo)}
                  type="button"
                >
                  {demo.etiqueta}
                </button>
              ))}
            </div>
          )}

          <form className="nice-auth-form" noValidate onSubmit={handleSubmit(enviarFormulario)}>
            <div className="nice-field">
              <label htmlFor="acceso-correo">Correo o usuario</label>
              <div className={`nice-input-box${errors.email ? ' nice-input-box--error' : ''}`}>
                <i aria-hidden="true" className="fa-regular fa-envelope" />
                <input
                  autoComplete="username"
                  id="acceso-correo"
                  placeholder="ejemplo@empresa.com"
                  type="text"
                  {...register('email', validacion.email)}
                />
              </div>
              {errors.email && <small className="nice-field-error">{errors.email.message}</small>}
            </div>

            <div className="nice-field">
              <label htmlFor="acceso-contrasena">Contraseña</label>
              <div className={`nice-input-box${errors.password ? ' nice-input-box--error' : ''}`}>
                <i aria-hidden="true" className="fa-solid fa-lock" />
                <input
                  autoComplete="current-password"
                  id="acceso-contrasena"
                  placeholder="••••••••"
                  type={mostrarContrasena ? 'text' : 'password'}
                  {...register('password', validacion.password)}
                />
                <button
                  aria-label={mostrarContrasena ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  className="nice-eye-btn"
                  onClick={() => setMostrarContrasena((visible) => !visible)}
                  type="button"
                >
                  <i className={`fa-regular ${mostrarContrasena ? 'fa-eye-slash' : 'fa-eye'}`} />
                </button>
              </div>
              {errors.password && <small className="nice-field-error">{errors.password.message}</small>}
            </div>

            <div className="nice-auth-row">
              <label className="nice-checkbox">
                <input type="checkbox" {...register('recordarme')} />
                <span>Recordar este dispositivo</span>
              </label>
              <button
                className="nice-link-btn"
                onClick={recuperarContrasenaModal}
                type="button"
              >
                ¿Olvidaste tu contraseña?
              </button>
            </div>

            <button className="nice-lime-submit" disabled={cargando} type="submit">
              <i aria-hidden="true" className="fa-solid fa-arrow-right-to-bracket" />
              {cargando ? 'Verificando…' : 'Iniciar Sesión'}
            </button>

            <div className="nice-auth-secondary-actions">
              <button className="nice-outline-btn" onClick={() => reset()} type="button">
                <i aria-hidden="true" className="fa-solid fa-eraser" />
                Limpiar
              </button>
              <NavLink className="nice-outline-btn" to="/registro">
                <i aria-hidden="true" className="fa-solid fa-user-plus" />
                Solicitar cuenta
              </NavLink>
            </div>
          </form>

          <p className="nice-auth-footer-text">
            ¿Necesitas restablecer acceso por enlace?{' '}
            <Link to="/recuperar-contrasena">Recuperar contraseña</Link>
          </p>
        </section>

        <aside aria-hidden="true" className="nice-auth-showcase">
          <div className="nice-showcase-grid" />
          <div className="nice-showcase-content">
            <span className="nice-showcase-badge">
              <i className="fa-solid fa-bolt" /> Control Integral en Tiempo Real
            </span>
            <h2>Potencia la rentabilidad y entrega de cada proyecto</h2>
            <p>
              Supervisa presupuestos, horas, entregables, auditoría y validaciones de clientes en un solo entorno unificado.
            </p>

            <div className="nice-showcase-cards">
              <div className="nice-preview-card nice-preview-card--dark">
                <span>Presupuesto Activo</span>
                <strong>$480,000</strong>
                <div className="nice-preview-pill">+18.4% eficiencia</div>
              </div>
              <div className="nice-preview-card nice-preview-card--lime">
                <span>Avance Global</span>
                <strong>+92%</strong>
                <small>Entregables al día</small>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </main>
  )
}

export { InicioSesion }
export default InicioSesion
