import { useEffect } from 'react'
import Swal from 'sweetalert2'
import { useFormulario } from '../../context/servicios/useFormulario.js'
import { ModalBase } from './ModalBase.jsx'

const emptyValues = {
  type: 'Alcance',
  summary: '',
  justification: '',
  impactDays: '0',
  budgetImpactMxn: '0',
}

const rules = {
  type: { required: true },
  summary: { required: true, minLength: 8 },
  justification: { required: true, minLength: 8 },
}

const SolicitudCambioModal = ({
  initialValue,
  isSaving = false,
  onClose,
  onSubmit,
  open,
  projectName,
}) => {
  const { values, errors, handleChange, reset, validate } = useFormulario(emptyValues, rules)

  useEffect(() => {
    if (!open) return
    reset({
      ...emptyValues,
      ...initialValue,
      justification: initialValue?.justification ?? initialValue?.summary ?? '',
      impactDays: String(initialValue?.impactDays ?? 0),
      budgetImpactMxn: String(initialValue?.budgetImpactMxn ?? 0),
    })
  }, [initialValue, open, reset])

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!validate()) return

    const impactDays = Number(values.impactDays)
    const budgetImpactMxn = Number(values.budgetImpactMxn)
    if (!Number.isFinite(impactDays) || impactDays < 0 || !Number.isFinite(budgetImpactMxn)) {
      await Swal.fire({
        icon: 'warning',
        title: 'Impacto inválido',
        text: 'Indica días no negativos y un impacto presupuestal válido.',
        confirmButtonText: 'Entendido',
      })
      return
    }

    const confirmation = await Swal.fire({
      icon: 'question',
      title: initialValue?.id ? 'Guardar cambios' : 'Enviar solicitud de cambio',
      text: projectName ? `Proyecto: ${projectName}` : 'La solicitud quedará pendiente de aprobación.',
      showCancelButton: true,
      confirmButtonText: initialValue?.id ? 'Guardar cambios' : 'Enviar solicitud',
      cancelButtonText: 'Seguir editando',
    })
    if (!confirmation.isConfirmed) return

    await onSubmit({
      ...values,
      impactDays,
      budgetImpactMxn,
    })
  }

  return (
    <ModalBase
      eyebrow="CONTROL DE CAMBIOS"
      onClose={onClose}
      open={open}
      size="wide"
      title={initialValue?.id ? 'Editar solicitud de cambio' : 'Nueva solicitud de cambio'}
    >
      <form className="pm-form" noValidate onSubmit={handleSubmit}>
        {projectName && <div className="glass-modal-context"><i className="fa-solid fa-diagram-project" /> Proyecto: <strong>{projectName}</strong></div>}
        <div className="pm-form-grid">
          <label className="pm-form-field">
            <span>Tipo de modificación</span>
            <select aria-invalid={Boolean(errors.type)} name="type" onChange={handleChange} value={values.type}>
              <option value="Alcance">Alcance</option>
              <option value="Tiempo">Tiempo</option>
              <option value="Costo">Costo</option>
              <option value="Alcance, tiempo y costo">Alcance, tiempo y costo</option>
            </select>
            {errors.type && <small className="pm-field-error">{errors.type}</small>}
          </label>
          <label className="pm-form-field">
            <span>Impacto estimado en cronograma (días)</span>
            <input min="0" name="impactDays" onChange={handleChange} type="number" value={values.impactDays} />
          </label>
        </div>
        <label className="pm-form-field">
          <span>Resumen del cambio</span>
          <textarea aria-invalid={Boolean(errors.summary)} name="summary" onChange={handleChange} rows="2" value={values.summary} />
          {errors.summary && <small className="pm-field-error">{errors.summary}</small>}
        </label>
        <div className="pm-form-grid">
          <label className="pm-form-field">
            <span>Justificación</span>
            <textarea aria-invalid={Boolean(errors.justification)} name="justification" onChange={handleChange} rows="3" value={values.justification} />
            {errors.justification && <small className="pm-field-error">{errors.justification}</small>}
          </label>
          <label className="pm-form-field">
            <span>Impacto estimado en presupuesto (MXN)</span>
            <input name="budgetImpactMxn" onChange={handleChange} step="0.01" type="number" value={values.budgetImpactMxn} />
            <small>Usa un valor negativo si el cambio reduce el presupuesto.</small>
          </label>
        </div>
        <div className="glass-modal-notice"><i className="fa-solid fa-circle-info" /> La aprobación final corresponde al cliente.</div>
        <div className="pm-modal-actions">
          <button className="pm-secondary-button" onClick={onClose} type="button">Cancelar</button>
          <button className="pm-primary-button" disabled={isSaving} type="submit">
            <i className={`fa-solid ${isSaving ? 'fa-spinner fa-spin' : 'fa-paper-plane'}`} />
            {isSaving ? 'Guardando…' : initialValue?.id ? 'Guardar cambios' : 'Enviar solicitud'}
          </button>
        </div>
      </form>
    </ModalBase>
  )
}

export { SolicitudCambioModal }
