import { useState } from 'react'
import { Link } from 'react-router-dom'
import { httpClient } from '../../api/httpClient.jsx'
import { useForm } from '../../hooks/useForm.jsx'
import { Icon } from '../../components/shared/Icon.jsx'
import '../../styles/auth.css'

const ForgotPassword = () => {
  const [message, setMessage] = useState('')
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { values, errors, handleChange, validate } = useForm(
    { email: '' },
    { email: { required: true, email: true } },
  )

  const handleSubmit = async (event) => {
    event.preventDefault()
    setFormError('')
    setMessage('')
    if (!validate()) return

    setIsSubmitting(true)
    try {
      const response = await httpClient.post('/forgot-password', { email: values.email })
      setMessage(response?.message ?? 'Si la cuenta existe, recibirás instrucciones para restablecer tu contraseña.')
    } catch (error) {
      setFormError(error.message || 'No se pudo enviar la solicitud. Intenta más tarde.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="auth-page auth-page--recovery">
      <div className="auth-decoration auth-decoration--one" />
      <div className="auth-decoration auth-decoration--two" />
      <section className="auth-panel recovery-panel">
        <Link aria-label="Volver a iniciar sesión" className="auth-brand" to="/login">
          <span className="brand-mark brand-mark--large">S<span>G</span></span>
          <span className="brand-copy">
            <strong>SGP<span>.</span></strong>
            <small>PROJECT CONTROL</small>
          </span>
        </Link>
        <div className="recovery-card">
          <span className="recovery-icon"><Icon name="file" size={22} /></span>
          <div className="eyebrow"><span /> ACCESO A TU CUENTA</div>
          <h1>Recuperar contraseña</h1>
          <p>Escribe el correo asociado a tu cuenta y te enviaremos las instrucciones para recuperar el acceso.</p>

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <label className="form-field">
              <span>Correo electrónico</span>
              <div className={`input-wrap${errors.email ? ' input-wrap--error' : ''}`}>
                <Icon name="users" size={18} />
                <input
                  autoComplete="email"
                  name="email"
                  onChange={handleChange}
                  placeholder="nombre@empresa.com"
                  type="email"
                  value={values.email}
                />
              </div>
              {errors.email && <small className="field-error">{errors.email}</small>}
            </label>
            {formError && <div className="form-alert" role="alert">{formError}</div>}
            {message && <div className="form-success" role="status">{message}</div>}
            <button className="primary-button" disabled={isSubmitting} type="submit">
              {isSubmitting ? 'Enviando…' : 'Enviar instrucciones'}
              {!isSubmitting && <Icon name="arrow" size={18} />}
            </button>
          </form>

          <Link className="back-to-login" to="/login">← Volver a Iniciar Sesión</Link>
        </div>
      </section>
      <aside className="recovery-aside">
        <div className="aside-grid" />
        <div className="recovery-aside-copy">
          <div className="aside-kicker"><span /> UN SOLO ESPACIO. TODO CONECTADO.</div>
          <h2>Retoma el<br />control de tus<br /><em>proyectos.</em></h2>
          <p>Tu equipo y tus avances te esperan.</p>
        </div>
      </aside>
    </main>
  )
}

export { ForgotPassword }
