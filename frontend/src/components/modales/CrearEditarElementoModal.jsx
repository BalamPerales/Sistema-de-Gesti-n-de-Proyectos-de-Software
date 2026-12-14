import { useEffect } from 'react'
import Swal from 'sweetalert2'
import { useFormulario } from '../../context/servicios/useFormulario.js'
import { ModalBase } from './ModalBase.jsx'

const deliverableValues = {
  title: '',
  responsibleId: '',
  dueDate: '',
  acceptanceCriteria: '',
  status: 'pending',
  estimatedHours: '0',
  progress: '0',
}

const memberValues = {
  name: '',
  profile: '',
  commercialRateMxn: '',
  internalRateMxn: '',
  estimatedHours: '0',
}

const CrearEditarElementoModal = ({
  initialValue,
  isSaving = false,
  members = [],
  mode = 'deliverable',
  onClose,
  onSubmit,
  open,
}) => {
  const isMember = mode === 'member'
  const defaults = isMember ? memberValues : deliverableValues
  const rules = isMember
    ? { name: { required: true, minLength: 2 }, profile: { required: true, minLength: 2 }, commercialRateMxn: { required: true }, internalRateMxn: { required: true } }
    : { title: { required: true, minLength: 3 }, dueDate: { required: true }, acceptanceCriteria: { required: true, minLength: 5 } }
  const { values, errors, handleChange, reset, validate } = useFormulario(defaults, rules)

  useEffect(() => {
    if (!open) return
    const formValue = initialValue ?? {}
    reset({
      ...defaults,
      ...formValue,
      commercialRateMxn: String(formValue.commercialRateMxn ?? ''),
      internalRateMxn: String(formValue.internalRateMxn ?? ''),
      estimatedHours: String(formValue.estimatedHours ?? 0),
      progress: String(formValue.progress ?? 0),
    })
  }, [defaults, initialValue, open, reset])

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!validate()) return

    const estimatedHours = Number(values.estimatedHours)
    const progress = Number(values.progress ?? 0)
    const commercialRateMxn = Number(values.commercialRateMxn)
    const internalRateMxn = Number(values.internalRateMxn)
    const validNumericValues = Number.isFinite(estimatedHours) && estimatedHours >= 0
      && (isMember
        ? Number.isFinite(commercialRateMxn) && commercialRateMxn > 0
          && Number.isFinite(internalRateMxn) && internalRateMxn > 0
        : Number.isFinite(progress) && progress >= 0 && progress <= 100)

    if (!validNumericValues) {
      await Swal.fire({
        icon: 'warning',
        title: 'Revisa los valores',
        text: isMember
          ? 'Las tarifas deben ser mayores a cero y las horas estimadas no pueden ser negativas.'
          : 'Las horas deben ser no negativas y el avance debe estar entre 0% y 100%.',
        confirmButtonText: 'Entendido',
      })
      return
    }

    const confirmation = await Swal.fire({
      icon: 'question',
      title: initialValue?.id ? 'Guardar cambios' : isMember ? 'Asignar integrante' : 'Crear entregable',
      text: 'Confirma que la información es correcta.',
      showCancelButton: true,
      confirmButtonText: initialValue?.id ? 'Guardar cambios' : 'Confirmar',
      cancelButtonText: 'Seguir editando',
    })
    if (!confirmation.isConfirmed) return

    await onSubmit({
      ...values,
      ...(isMember
        ? { commercialRateMxn, internalRateMxn }
        : { progress, status: values.status === 'approved' ? 'approved' : values.status }),
      estimatedHours,
    })
  }

  const title = isMember
    ? initialValue?.id ? 'Editar integrante' : 'Asignar integrante'
    : initialValue?.id ? 'Editar entregable' : 'Crear entregable'

  return (
    <ModalBase
      eyebrow={isMember ? 'EQUIPO DEL PROYECTO' : 'PLANIFICACIÓN DEL PROYECTO'}
      onClose={onClose}
      open={open}
      size="wide"
      title={title}
    >
      <form className="pm-form" noValidate onSubmit={handleSubmit}>
        {isMember ? (
          <>
            <label className="pm-form-field">
              <span>Nombre del integrante</span>
              <input aria-invalid={Boolean(errors.name)} name="name" onChange={handleChange} value={values.name} />
              {errors.name && <small className="pm-field-error">{errors.name}</small>}
            </label>
            <label className="pm-form-field">
              <span>Perfil técnico</span>
              <input aria-invalid={Boolean(errors.profile)} name="profile" onChange={handleChange} placeholder="Ej. Desarrollador Backend" value={values.profile} />
              {errors.profile && <small className="pm-field-error">{errors.profile}</small>}
            </label>
            <div className="pm-form-grid">
              <label className="pm-form-field">
                <span>Tarifa comercial (MXN/h)</span>
                <input aria-invalid={Boolean(errors.commercialRateMxn)} min="0.01" name="commercialRateMxn" onChange={handleChange} step="0.01" type="number" value={values.commercialRateMxn} />
                {errors.commercialRateMxn && <small className="pm-field-error">{errors.commercialRateMxn}</small>}
              </label>
              <label className="pm-form-field">
                <span>Costo interno (MXN/h)</span>
                <input aria-invalid={Boolean(errors.internalRateMxn)} min="0.01" name="internalRateMxn" onChange={handleChange} step="0.01" type="number" value={values.internalRateMxn} />
                {errors.internalRateMxn && <small className="pm-field-error">{errors.internalRateMxn}</small>}
              </label>
            </div>
            <label className="pm-form-field">
              <span>Horas estimadas asignadas</span>
              <input min="0" name="estimatedHours" onChange={handleChange} type="number" value={values.estimatedHours} />
            </label>
          </>
        ) : (
          <>
            <label className="pm-form-field">
              <span>Nombre del entregable</span>
              <input aria-invalid={Boolean(errors.title)} name="title" onChange={handleChange} value={values.title} />
              {errors.title && <small className="pm-field-error">{errors.title}</small>}
            </label>
            <div className="pm-form-grid">
              <label className="pm-form-field">
                <span>Responsable</span>
                <select name="responsibleId" onChange={handleChange} value={values.responsibleId}>
                  <option value="">Sin asignar</option>
                  {members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}
                </select>
              </label>
              <label className="pm-form-field">
                <span>Fecha límite</span>
                <input aria-invalid={Boolean(errors.dueDate)} name="dueDate" onChange={handleChange} type="date" value={values.dueDate} />
                {errors.dueDate && <small className="pm-field-error">{errors.dueDate}</small>}
              </label>
            </div>
            <label className="pm-form-field">
              <span>Criterios de aceptación</span>
              <textarea aria-invalid={Boolean(errors.acceptanceCriteria)} name="acceptanceCriteria" onChange={handleChange} rows="3" value={values.acceptanceCriteria} />
              {errors.acceptanceCriteria && <small className="pm-field-error">{errors.acceptanceCriteria}</small>}
            </label>
            <div className="pm-form-grid pm-form-grid--three">
              <label className="pm-form-field">
                <span>Estado</span>
                <select name="status" onChange={handleChange} value={values.status}>
                  <option value="pending">Pendiente</option>
                  <option value="in_progress">En proceso</option>
                  <option value="approved">Aprobado</option>
                  <option value="returned">Devuelto</option>
                </select>
              </label>
              <label className="pm-form-field">
                <span>Horas estimadas</span>
                <input min="0" name="estimatedHours" onChange={handleChange} type="number" value={values.estimatedHours} />
              </label>
              <label className="pm-form-field">
                <span>Avance (%)</span>
                <input max="100" min="0" name="progress" onChange={handleChange} type="number" value={values.progress} />
              </label>
            </div>
          </>
        )}
        <div className="pm-modal-actions">
          <button className="pm-secondary-button" onClick={onClose} type="button">Cancelar</button>
          <button className="pm-primary-button" disabled={isSaving} type="submit">
            <i className={`fa-solid ${isSaving ? 'fa-spinner fa-spin' : 'fa-floppy-disk'}`} />
            {isSaving ? 'Guardando…' : initialValue?.id ? 'Guardar cambios' : isMember ? 'Asignar integrante' : 'Guardar entregable'}
          </button>
        </div>
      </form>
    </ModalBase>
  )
}

export { CrearEditarElementoModal }
