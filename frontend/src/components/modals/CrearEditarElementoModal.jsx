import { useEffect } from 'react'
import Swal from 'sweetalert2'
import { useForm } from '../../hooks/useForm.jsx'
import { BaseGlassModal } from './BaseGlassModal.jsx'

const deliverableValues = {
  title: '',
  responsibleId: '',
  dueDate: '',
  acceptanceCriteria: '',
  status: 'pending',
  estimatedHours: '0',
  progress: '0',
  weightPercentage: '0',
  requiresClientApproval: true,
}

const memberValues = {
  usuario_id: '',
  perfil_profesional_id: '',
  name: '',
  profile: '',
  commercialRateMxn: '',
  internalRateMxn: '',
  estimatedHours: '0',
}

const resolveProfileRates = (profileItem) => {
  if (!profileItem) return { commercialRate: '', internalRate: '' }
  const tarifas = Array.isArray(profileItem.tarifas_referencia)
    ? profileItem.tarifas_referencia
    : Array.isArray(profileItem.tarifasReferencia) ? profileItem.tarifasReferencia : []
  const activeRate = tarifas.find((t) => t.activa || t.vigente) ?? tarifas[0] ?? {}

  const commercial = Number(
    activeRate.tarifa_comercial_hora
    ?? activeRate.tarifa_hora
    ?? profileItem.tarifa_comercial_hora
    ?? profileItem.tarifa_hora
    ?? 0,
  ) || ''

  const internal = Number(
    activeRate.costo_interno_hora
    ?? activeRate.costo_hora
    ?? profileItem.costo_interno_hora
    ?? profileItem.costo_hora
    ?? 0,
  ) || ''

  return {
    commercialRate: commercial ? String(commercial) : '',
    internalRate: internal ? String(internal) : '',
  }
}

const CrearEditarElementoModal = ({
  catalogProfiles = [],
  catalogUsers = [],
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
    ? {
      ...(catalogUsers.length ? { usuario_id: { required: true } } : { name: { required: true, minLength: 2 } }),
      ...(catalogProfiles.length ? { perfil_profesional_id: { required: true } } : { profile: { required: true, minLength: 2 } }),
      commercialRateMxn: { required: true },
      internalRateMxn: { required: true },
    }
    : {
      title: { required: true, minLength: 3 },
      responsibleId: { required: true },
      dueDate: { required: true },
      acceptanceCriteria: { required: true, minLength: 5 },
    }
  const { values, errors, handleChange, setFieldValue, reset, validate } = useForm(defaults, rules)

  useEffect(() => {
    if (!open) return
    const formValue = initialValue ?? {}
    reset({
      ...defaults,
      ...formValue,
      responsibleId: String(formValue.responsibleId ?? formValue.responsable_id ?? ''),
      dueDate: String(formValue.dueDate ?? '').slice(0, 10),
      usuario_id: String(formValue.usuario_id ?? ''),
      perfil_profesional_id: String(formValue.perfil_profesional_id ?? ''),
      commercialRateMxn: String(formValue.commercialRateMxn ?? ''),
      internalRateMxn: String(formValue.internalRateMxn ?? ''),
      estimatedHours: String(formValue.estimatedHours ?? 0),
      progress: String(formValue.progress ?? 0),
      weightPercentage: String(formValue.weightPercentage ?? formValue.peso_porcentaje ?? 0),
      requiresClientApproval: Boolean(formValue.requiresClientApproval ?? formValue.requiere_aprobacion_cliente ?? true),
    })
  }, [defaults, initialValue, open, reset])

  const handleUserSelect = (event) => {
    const selectedId = event.target.value
    setFieldValue('usuario_id', selectedId)
    const foundUser = catalogUsers.find((u) => String(u.id) === String(selectedId))
    if (foundUser) {
      setFieldValue('name', foundUser.nombre ?? foundUser.name ?? '')
    }
  }

  const handleProfileSelect = (event) => {
    const selectedProfileId = event.target.value
    setFieldValue('perfil_profesional_id', selectedProfileId)
    const foundProfile = catalogProfiles.find((p) => String(p.id) === String(selectedProfileId))
    if (foundProfile) {
      setFieldValue('profile', foundProfile.nombre ?? foundProfile.codigo ?? '')
      const { commercialRate, internalRate } = resolveProfileRates(foundProfile)
      if (commercialRate) setFieldValue('commercialRateMxn', commercialRate)
      if (internalRate) setFieldValue('internalRateMxn', internalRate)
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!validate()) return

    const estimatedHours = Number(values.estimatedHours)
    const progress = Number(values.progress ?? 0)
    const weightPercentage = Number(values.weightPercentage ?? 0)
    const commercialRateMxn = Number(values.commercialRateMxn)
    const internalRateMxn = Number(values.internalRateMxn)
    const validNumericValues = Number.isFinite(estimatedHours) && estimatedHours >= 0
      && (isMember
        ? Number.isFinite(commercialRateMxn) && commercialRateMxn > 0
          && Number.isFinite(internalRateMxn) && internalRateMxn >= 0
        : Number.isFinite(progress) && progress >= 0 && progress <= 100
          && Number.isFinite(weightPercentage) && weightPercentage >= 0 && weightPercentage <= 100)

    if (!validNumericValues) {
      await Swal.fire({
        icon: 'warning',
        title: 'Revisa los valores',
        text: isMember
          ? 'La tarifa comercial debe ser mayor a cero, el costo interno no negativo y las horas no negativas.'
          : 'Las horas deben ser no negativas y tanto el avance como el peso deben estar entre 0% y 100%.',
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
      cancelButtonText: 'Cancelar',
    })

    if (!confirmation.isConfirmed) return
    await onSubmit({
      ...values,
      estimatedHours,
      progress,
      weightPercentage,
      requiresClientApproval: Boolean(values.requiresClientApproval),
      commercialRateMxn,
      internalRateMxn,
    })
  }

  const title = isMember
    ? initialValue?.id ? 'Editar integrante' : 'Asignar integrante'
    : initialValue?.id ? 'Editar entregable' : 'Crear entregable'

  return (
    <BaseGlassModal eyebrow={isMember ? 'Equipo del proyecto' : 'Planificación del proyecto'} onClose={onClose} open={open} title={title}>
      <form className="pm-modal-form" noValidate onSubmit={handleSubmit}>
        {isMember ? (
          <>
            {catalogUsers.length > 0 ? (
              <label className="pm-form-field">
                <span>Colaborador del catálogo</span>
                <select aria-invalid={Boolean(errors.usuario_id)} name="usuario_id" onChange={handleUserSelect} value={values.usuario_id}>
                  <option value="">Selecciona un colaborador…</option>
                  {catalogUsers.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.nombre ?? u.name} ({u.email})
                    </option>
                  ))}
                </select>
                {errors.usuario_id && <small className="pm-field-error">{errors.usuario_id}</small>}
              </label>
            ) : (
              <label className="pm-form-field">
                <span>Nombre del integrante</span>
                <input aria-invalid={Boolean(errors.name)} name="name" onChange={handleChange} value={values.name} />
                {errors.name && <small className="pm-field-error">{errors.name}</small>}
              </label>
            )}

            {catalogProfiles.length > 0 ? (
              <label className="pm-form-field">
                <span>Perfil profesional</span>
                <select aria-invalid={Boolean(errors.perfil_profesional_id)} name="perfil_profesional_id" onChange={handleProfileSelect} value={values.perfil_profesional_id}>
                  <option value="">Selecciona un perfil…</option>
                  {catalogProfiles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nombre} ({p.codigo})
                    </option>
                  ))}
                </select>
                {errors.perfil_profesional_id && <small className="pm-field-error">{errors.perfil_profesional_id}</small>}
              </label>
            ) : (
              <label className="pm-form-field">
                <span>Perfil o rol</span>
                <input aria-invalid={Boolean(errors.profile)} name="profile" onChange={handleChange} value={values.profile} />
                {errors.profile && <small className="pm-field-error">{errors.profile}</small>}
              </label>
            )}

            <div className="pm-form-grid">
              <label className="pm-form-field">
                <span>Tarifa comercial (MXN/h)</span>
                <input aria-invalid={Boolean(errors.commercialRateMxn)} min="0.01" name="commercialRateMxn" onChange={handleChange} step="0.01" type="number" value={values.commercialRateMxn} />
                {errors.commercialRateMxn && <small className="pm-field-error">{errors.commercialRateMxn}</small>}
              </label>
              <label className="pm-form-field">
                <span>Costo interno (MXN/h)</span>
                <input aria-invalid={Boolean(errors.internalRateMxn)} min="0" name="internalRateMxn" onChange={handleChange} step="0.01" type="number" value={values.internalRateMxn} />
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
                <select aria-invalid={Boolean(errors.responsibleId)} name="responsibleId" onChange={handleChange} value={values.responsibleId}>
                  <option value="">Selecciona responsable…</option>
                  {members.map((member) => {
                    const userVal = member.userId ?? member.id
                    return <option key={member.id} value={userVal}>{member.name}</option>
                  })}
                </select>
                {errors.responsibleId && <small className="pm-field-error">{errors.responsibleId}</small>}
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
                <span>Horas estimadas</span>
                <input min="0" name="estimatedHours" onChange={handleChange} type="number" value={values.estimatedHours} />
              </label>
              <label className="pm-form-field">
                <span>Peso (%)</span>
                <input max="100" min="0" name="weightPercentage" onChange={handleChange} step="0.01" type="number" value={values.weightPercentage} />
              </label>
              <label className="pm-form-field">
                <span>Avance (%)</span>
                <input max="100" min="0" name="progress" onChange={handleChange} type="number" value={values.progress} />
              </label>
            </div>
            <label className="pm-form-field" style={{ flexDirection: 'row', alignItems: 'center', gap: '0.6rem', cursor: 'pointer' }}>
              <input
                checked={Boolean(values.requiresClientApproval)}
                name="requiresClientApproval"
                onChange={(e) => setFieldValue('requiresClientApproval', e.target.checked)}
                type="checkbox"
                style={{ width: 'auto' }}
              />
              <span>Requiere aprobación del cliente (mostrar en Portal del Cliente)</span>
            </label>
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
    </BaseGlassModal>
  )
}

export { CrearEditarElementoModal }
