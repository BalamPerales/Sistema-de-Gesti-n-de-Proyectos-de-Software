import { useEffect } from 'react'
import Swal from 'sweetalert2'
import { useFormulario } from '../../context/servicios/useFormulario.js'
import { ModalBase } from './ModalBase.jsx'

const decisionLabels = {
  approved: 'Aprobar',
  returned: 'Devolver con correcciones',
  rejected: 'Rechazar',
}

const emptyValues = { decision: 'approved', observations: '' }

const ValidarCorreccionesModal = ({
  decisionOptions = ['approved', 'returned', 'rejected'],
  initialDecision = 'approved',
  isSaving = false,
  item,
  onClose,
  onSubmit,
  open,
}) => {
  const { values, errors, handleChange, reset, validate } = useFormulario(emptyValues, {
    decision: { required: true },
  })

  useEffect(() => {
    if (!open) return
    reset({ decision: initialDecision, observations: '' })
  }, [initialDecision, item?.id, open, reset])

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!validate()) return
    const observations = values.observations.trim()
    if (values.decision !== 'approved' && !observations) {
      await Swal.fire({
        icon: 'warning',
        title: 'Observaciones obligatorias',
        text: 'Escribe qué debe corregirse o por qué se rechaza antes de continuar.',
        confirmButtonText: 'Entendido',
      })
      return
    }

    const confirmation = await Swal.fire({
      icon: values.decision === 'approved' ? 'question' : 'warning',
      title: `${decisionLabels[values.decision]} este elemento`,
      text: `Confirma la decisión para “${item?.title ?? item?.summary ?? 'el elemento seleccionado'}”.`,
      showCancelButton: true,
      confirmButtonText: 'Confirmar y enviar',
      cancelButtonText: 'Volver',
    })
    if (!confirmation.isConfirmed) return

    await onSubmit({ decision: values.decision, observations })
  }

  const evidenceItems = item?.evidences ?? []

  return (
    <ModalBase
      eyebrow="VALIDACIÓN Y CONTROL DE CALIDAD"
      onClose={onClose}
      open={open}
      size="wide"
      title="Validar y solicitar correcciones"
    >
      <div className="glass-review-summary">
        <span className="pm-eyebrow">{item?.type ?? (item?.title ? 'ENTREGABLE' : 'SOLICITUD DE CAMBIO')}</span>
        <h3>{item?.title ?? item?.summary ?? 'Elemento de proyecto'}</h3>
        {item?.acceptanceCriteria && <p><strong>Criterios de aceptación</strong>{item.acceptanceCriteria}</p>}
        {item?.justification && <p><strong>Justificación</strong>{item.justification}</p>}
        {!item?.acceptanceCriteria && !item?.justification && item?.summary && <p>{item.summary}</p>}
        {evidenceItems.length > 0 && (
          <div className="glass-review-evidence">
            <strong>Evidencia adjunta</strong>
            {evidenceItems.map((evidence) => (
              <span key={evidence.id}><i className="fa-solid fa-paperclip" /> {evidence.fileName || evidence.link || 'Archivo de evidencia'}</span>
            ))}
          </div>
        )}
      </div>
      <form className="pm-form" noValidate onSubmit={handleSubmit}>
        <div className="pm-form-grid">
          <label className="pm-form-field">
            <span>Dictamen</span>
            <select aria-invalid={Boolean(errors.decision)} name="decision" onChange={handleChange} value={values.decision}>
              {decisionOptions.map((decision) => (
                <option key={decision} value={decision}>{decisionLabels[decision] ?? decision}</option>
              ))}
            </select>
          </label>
          <label className="pm-form-field">
            <span>Observaciones {values.decision !== 'approved' ? '(obligatorias)' : '(opcionales)'}</span>
            <textarea
              aria-invalid={values.decision !== 'approved' && !values.observations.trim()}
              name="observations"
              onChange={handleChange}
              placeholder={values.decision === 'approved' ? 'Comentario opcional…' : 'Describe con claridad qué debe corregirse…'}
              rows="3"
              value={values.observations}
            />
          </label>
        </div>
        <div className="pm-modal-actions">
          <button className="pm-secondary-button" onClick={onClose} type="button">Cancelar</button>
          <button className="pm-primary-button" disabled={isSaving} type="submit">
            <i className={`fa-solid ${isSaving ? 'fa-spinner fa-spin' : 'fa-paper-plane'}`} />
            {isSaving ? 'Enviando…' : 'Confirmar y enviar'}
          </button>
        </div>
      </form>
    </ModalBase>
  )
}

export { ValidarCorreccionesModal }
