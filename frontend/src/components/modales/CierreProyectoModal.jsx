import { useEffect } from 'react'
import Swal from 'sweetalert2'
import { useFormulario } from '../../context/servicios/useFormulario.js'
import { ModalBase } from './ModalBase.jsx'

const emptyValues = {
  closureSummary: '',
  confirmed: '',
  password: '',
}

const CierreProyectoModal = ({
  initialSummary = '',
  isSaving = false,
  metrics = [],
  onClose,
  onSubmit,
  open,
  projectName,
}) => {
  const { values, errors, handleChange, reset, setFieldValue, validate } = useFormulario(emptyValues, {
    confirmed: { required: true, requiredMessage: 'Debes confirmar que comprendes el cierre.' },
    password: { required: true },
  })

  useEffect(() => {
    if (!open) return
    reset({ ...emptyValues, closureSummary: initialSummary })
  }, [initialSummary, open, reset])

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!validate()) {
      await Swal.fire({
        icon: 'warning',
        title: 'Confirma el cierre',
        text: 'Acepta la conformidad e ingresa tu contraseña para continuar.',
        confirmButtonText: 'Entendido',
      })
      return
    }

    const confirmation = await Swal.fire({
      icon: 'warning',
      title: 'Cierre definitivo del proyecto',
      text: `Se bloqueará la edición de “${projectName}”. Esta acción no se puede deshacer desde la interfaz.`,
      showCancelButton: true,
      confirmButtonText: 'Cerrar definitivamente',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#dc3545',
      focusCancel: true,
    })
    if (!confirmation.isConfirmed) return

    await onSubmit({
      password: values.password,
      closureSummary: values.closureSummary.trim(),
    })
  }

  return (
    <ModalBase
      eyebrow="ACCIÓN CRÍTICA"
      onClose={onClose}
      open={open}
      size="wide"
      title="Confirmación de cierre de proyecto"
    >
      <form className="pm-form" noValidate onSubmit={handleSubmit}>
        <div className="glass-closure-project">
          <span className="pm-eyebrow">PROYECTO A CERRAR</span>
          <strong>{projectName}</strong>
        </div>
        <div className="glass-closure-metrics">
          {metrics.map((metric) => (
            <div key={metric.label}><span>{metric.label}</span><strong>{metric.value}</strong></div>
          ))}
        </div>
        <label className="pm-form-field">
          <span>Resumen final de entrega</span>
          <textarea name="closureSummary" onChange={handleChange} rows="3" value={values.closureSummary} />
        </label>
        <div className="glass-modal-warning" role="alert">
          <i className="fa-solid fa-triangle-exclamation" />
          <span><strong>El proyecto quedará bloqueado para edición.</strong> El cierre será registrado en el sistema y no podrá revertirse desde esta pantalla.</span>
        </div>
        <label className="glass-modal-consent">
          <input
            checked={Boolean(values.confirmed)}
            onChange={(event) => setFieldValue('confirmed', event.target.checked ? 'yes' : '')}
            type="checkbox"
          />
          <span>Confirmo que revisé los requisitos y estoy de acuerdo con cerrar definitivamente el proyecto.</span>
        </label>
        {errors.confirmed && <small className="pm-field-error">{errors.confirmed}</small>}
        <label className="pm-form-field">
          <span>Contraseña de confirmación</span>
          <input
            aria-invalid={Boolean(errors.password)}
            autoComplete="current-password"
            name="password"
            onChange={handleChange}
            type="password"
            value={values.password}
          />
          {errors.password && <small className="pm-field-error">{errors.password}</small>}
        </label>
        <div className="pm-modal-actions">
          <button className="pm-secondary-button" onClick={onClose} type="button">Cancelar</button>
          <button className="pm-primary-button pm-danger-button" disabled={isSaving} type="submit">
            <i className={`fa-solid ${isSaving ? 'fa-spinner fa-spin' : 'fa-lock'}`} />
            {isSaving ? 'Cerrando…' : 'Confirmar cierre definitivo'}
          </button>
        </div>
      </form>
    </ModalBase>
  )
}

export { CierreProyectoModal }
