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
    : { title: { required: true, minLength: 3 }, dueDate: { required: true }, acceptanceCriteria: { required: true, minLength: 5 } }
  const { values, errors, handleChange, setFieldValue, reset, validate } = useForm(defaults, rules)

  useEffect(() => {
    if (!open) return
    const formValue = initialValue ?? {}
    reset({
      ...defaults,
      ...formValue,
      usuario_id: String(formValue.usuario_id ?? ''),
      perfil_profesional_id: String(formValue.perfil_profesional_id ?? ''),
      commercialRateMxn: String(formValue.commercialRateMxn ?? ''),
      internalRateMxn: String(formValue.internalRateMxn ?? ''),
      estimatedHours: String(formValue.estimatedHours ?? 0),
      progress: String(formValue.progress ?? 0),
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
    const commercialRateMxn = Number(values.commercialRateMxn)
    const internalRateMxn = Number(values.internalRateMxn)
    const validNumericValues = Number.isFinite(estimatedHours) && estimatedHours >= 0
      && (isMember
        ? Number.isFinite(commercialRateMxn) && commercialRateMxn > 0
          && Number.isFinite(internalRateMxn) && internalRateMxn >= 0
        : Number.isFinite(progress) && progress >= 0 && progress <= 100)

    if (!validNumericValues) {
      await Swal.fire({
        icon: 'warning',
        title: 'Revisa los valores',
        text: isMember
          ? 'La tarifa comercial debe ser mayor a cero, el costo interno no negativo y las horas no negativas.'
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
        ? {
          usuario_id: values.usuario_id ? Number(values.usuario_id) : undefined,
          perfil_profesional_id: values.perfil_profesional_id ? Number(values.perfil_profesional_id) : undefined,
          commercialRateMxn,
          internalRateMxn,
        }
        : { progress, status: values.status === 'approved' ? 'approved' : values.status }),
      estimatedHours,
    })
  }

  const title = isMember
    ? initialValue?.id ? 'Editar integrante' : 'Asignar integrante'
    : initialValue?.id ? 'Editar entregable' : 'Crear entregable'

  return (
    <BaseGlassModal
      eyebrow={isMember ? 'EQUIPO DEL PROYECTO' : 'PLANIFICACIÓN DEL PROYECTO'}
      onClose={onClose}
      open={open}
      size="wide"
      title={title}
    >
      <form className="pm-form" noValidate onSubmit={handleSubmit}>
        {isMember ? (
          <>
            {catalogUsers.length > 0 ? (
              <label className="pm-form-field">
                <span>Colaborador</span>
                <select
                  aria-invalid={Boolean(errors.usuario_id)}
                  name="usuario_id"
                  onChange={handleUserSelect}
                  value={values.usuario_id}
                >
                  <option value="">Selecciona un colaborador…</option>
                  {catalogUsers.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.nombre ?? user.name} ({user.email})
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
                <span>Perfil técnico</span>
                <select
                  aria-invalid={Boolean(errors.perfil_profesional_id)}
                  name="perfil_profesional_id"
                  onChange={handleProfileSelect}
                  value={values.perfil_profesional_id}
                >
                  <option value="">Selecciona un perfil…</option>
                  {catalogProfiles.map((profile) => (
                    <option key={profile.id} value={profile.id}>
                      {profile.nombre} ({profile.codigo})
                    </option>
                  ))}
                </select>
                {errors.perfil_profesional_id && <small className="pm-field-error">{errors.perfil_profesional_id}</small>}
              </label>
            ) : (
              <label className="pm-form-field">
                <span>Perfil técnico</span>
                <input aria-invalid={Boolean(errors.profile)} name="profile" onChange={handleChange} placeholder="Ej. Desarrollador Backend" value={values.profile} />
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
    </BaseGlassModal>
  )
}

export { CrearEditarElementoModal }