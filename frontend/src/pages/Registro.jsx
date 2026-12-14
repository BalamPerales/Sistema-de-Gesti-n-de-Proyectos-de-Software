import { useForm } from 'react-hook-form'
import { NavLink, useNavigate } from 'react-router-dom'
import Swal from 'sweetalert2'

const Registro = () => {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm()
  const navegacion = useNavigate()

  const enviarRegistro = async (datos) => {
    await Swal.fire({
      icon: 'success',
      title: 'Solicitud registrada',
      text: `Gracias ${datos.nombre}. Un administrador validará tu acceso para ${datos.correo}.`,
      confirmButtonText: 'Ir a Iniciar Sesión',
      confirmButtonColor: '#073B27',
    })
    navegacion('/iniciar-sesion')
  }

  return (
    <main className="nice-auth-shell">
      <div className="nice-auth-split">
        <section className="nice-auth-form-side">
          <NavLink className="nice-auth-brand" to="/iniciar-sesion">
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
          </NavLink>

          <div className="nice-auth-header">
            <h1>Solicitar Cuenta</h1>
            <p>Completa tus datos para solicitar acceso a la plataforma SGP</p>
          </div>

          <form className="nice-auth-form" noValidate onSubmit={handleSubmit(enviarRegistro)}>
            <div className="nice-form-two-col">
              <div className="nice-field">
                <label htmlFor="registro-nombre">Nombre</label>
                <div className={`nice-input-box${errors.nombre ? ' nice-input-box--error' : ''}`}>
                  <i aria-hidden="true" className="fa-regular fa-user" />
                  <input
                    id="registro-nombre"
                    placeholder="Tu nombre"
                    type="text"
                    {...register('nombre', { required: 'El nombre es obligatorio' })}
                  />
                </div>
                {errors.nombre && <small className="nice-field-error">{errors.nombre.message}</small>}
              </div>

              <div className="nice-field">
                <label htmlFor="registro-apellido">Apellido</label>
                <div className={`nice-input-box${errors.apellido ? ' nice-input-box--error' : ''}`}>
                  <i aria-hidden="true" className="fa-solid fa-user-tag" />
                  <input
                    id="registro-apellido"
                    placeholder="Tu apellido"
                    type="text"
                    {...register('apellido', { required: 'El apellido es obligatorio' })}
                  />
                </div>
                {errors.apellido && <small className="nice-field-error">{errors.apellido.message}</small>}
              </div>
            </div>

            <div className="nice-field">
              <label htmlFor="registro-correo">Correo corporativo</label>
              <div className={`nice-input-box${errors.correo ? ' nice-input-box--error' : ''}`}>
                <i aria-hidden="true" className="fa-regular fa-envelope" />
                <input
                  id="registro-correo"
                  placeholder="ejemplo@empresa.com"
                  type="email"
                  {...register('correo', {
                    required: 'El correo es obligatorio',
                    pattern: {
                      value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                      message: 'Ingresa un correo válido',
                    },
                  })}
                />
              </div>
              {errors.correo && <small className="nice-field-error">{errors.correo.message}</small>}
            </div>

            <div className="nice-field">
              <label htmlFor="registro-contrasena">Contraseña</label>
              <div className={`nice-input-box${errors.contrasena ? ' nice-input-box--error' : ''}`}>
                <i aria-hidden="true" className="fa-solid fa-lock" />
                <input
                  id="registro-contrasena"
                  placeholder="••••••••"
                  type="password"
                  {...register('contrasena', {
                    required: 'La contraseña es obligatoria',
                    minLength: { value: 6, message: 'Mínimo 6 caracteres' },
                  })}
                />
              </div>
              {errors.contrasena && <small className="nice-field-error">{errors.contrasena.message}</small>}
            </div>

            <button className="nice-lime-submit" type="submit">
              <i aria-hidden="true" className="fa-solid fa-circle-check" />
              Enviar Solicitud
            </button>

            <div className="nice-auth-secondary-actions">
              <button className="nice-outline-btn" onClick={() => reset()} type="button">
                <i aria-hidden="true" className="fa-solid fa-eraser" />
                Limpiar
              </button>
              <NavLink className="nice-outline-btn" to="/iniciar-sesion">
                <i aria-hidden="true" className="fa-solid fa-arrow-right-to-bracket" />
                Iniciar Sesión
              </NavLink>
            </div>
          </form>
        </section>

        <aside aria-hidden="true" className="nice-auth-showcase">
          <div className="nice-showcase-grid" />
          <div className="nice-showcase-content">
            <span className="nice-showcase-badge">
              <i className="fa-solid fa-users-gear" /> Roles y Permisos
            </span>
            <h2>Colaboración estructurada para equipos de software</h2>
            <p>
              Perfiles dedicados para Administradores, Gerentes de Proyecto, Colaboradores y Clientes externos.
            </p>
          </div>
        </aside>
      </div>
    </main>
  )
}

export { Registro }
export default Registro
