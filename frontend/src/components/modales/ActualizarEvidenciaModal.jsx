import { useEffect } from 'react'
import Swal from 'sweetalert2'
import { useFormulario } from '../../context/servicios/useFormulario.js'
import { ModalBase } from './ModalBase.jsx'

const emptyValues = {
  file: null,
  link: '',
  progress: '0',
  notes: '',
}

const isValidHttpUrl = (value) => {
  if (!value) return true
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol)
  } catch {
    return false
  }
}

const ActualizarEvidenciaModal = ({
  initialValue,
  isSaving = false,
  onClose,
  onSubmit,
  open,
  task,
}) => {
  const { values, handleChange, reset } = useFormulario(emptyValues)

  useEffect(() => {
    if (!open) return
    reset({
      ...emptyValues,
      ...initialValue,
      file: null,
      progress: String(initialValue?.progress ?? task?.progress ?? 0),
    })
  }, [initialValue, open, reset, task?.progress])

  const handleSubmit = async (event) => {
    event.preventDefault()
    const link = String(values.link ?? '').trim()
    const notes = String(values.notes ?? '').trim()
    if (!values.file && !link && !notes) {
      await Swal.fire({
        icon: 'warning',
        title: 'Agrega una evidencia',
        text: 'Adjunta un archivo, pega un enlace o escribe comentarios técnicos.',
        confirmButtonText: 'Entendido',
      })
      return
    }
    if (!isValidHttpUrl(link)) {
      await Swal.fire({
        icon: 'warning',
        title: 'Enlace inválido',
        text: 'El enlace debe comenzar con http:// o https://.',
        confirmButtonText: 'Entendido',
      })
      return
    }
    if (values.file && values.file.size > 10 * 1024 * 1024) {
      await Swal.fire({
        icon: 'warning',
        title: 'Archivo demasiado grande',
        text: 'El archivo no puede superar 10 MB.',
        confirmButtonText: 'Entendido',
      })
      return
    }
    const progress = Number(values.progress)
    if (!Number.isFinite(progress) || progress < 0 || progress > 100) {
      await Swal.fire({
        icon: 'warning',
        title: 'Avance inválido',
        text: 'El avance debe estar entre 0% y 100%.',
        confirmButtonText: 'Entendido',
      })
      return
    }

    const confirmation = await Swal.fire({
      icon: 'question',
      title: 'Enviar evidencia a revisión',
      text: task?.title ? `Actividad: ${task.title}` : 'Confirma el envío de la evidencia.',
      showCancelButton: true,
      confirmButtonText: 'Guardar y enviar',
      cancelButtonText: 'Seguir editando',
    })
    if (!confirmation.isConfirmed) return

    await onSubmit({
      file: values.file,
      fileName: values.file?.name ?? initialValue?.fileName ?? '',
      evidenceId: initialValue?.id ?? '',
      link,
      progress,
      notes,
    })
  }

  return (
    <ModalBase
      eyebrow="EVIDENCIA DE ENTREGA"
      onClose={onClose}
      open={open}
      title={task?.title ? `Actualizar evidencia · ${task.title}` : 'Actualizar evidencia'}
    >
      <form className="pm-form" noValidate onSubmit={handleSubmit}>
        {task?.status && <div className="glass-modal-context"><i className="fa-solid fa-circle-info" /> Estado actual: <strong>{task.status}</strong></div>}
        <label className="pm-form-field">
          <span>Archivo de evidencia</span>
          <input accept=".pdf,.png,.jpg,.jpeg,.doc,.docx,.xls,.xlsx,.zip" name="file" onChange={handleChange} type="file" />
          <small>Opcional · máximo 10 MB. También puedes compartir un enlace o comentarios.</small>
          {values.file && <span className="glass-modal-file"><i className="fa-solid fa-paperclip" /> {values.file.name}</span>}
          {!values.file && initialValue?.fileName && <span className="glass-modal-file"><i className="fa-solid fa-paperclip" /> Archivo actual: {initialValue.fileName}</span>}
        </label>
        <label className="pm-form-field">
          <span>Enlace de repositorio o Drive</span>
          <input name="link" onChange={handleChange} placeholder="https://…" type="url" value={values.link} />
        </label>
        <div className="pm-form-grid">
          <label className="pm-form-field">
            <span>Porcentaje de avance</span>
            <input max="100" min="0" name="progress" onChange={handleChange} type="number" value={values.progress} />
          </label>
          <label className="pm-form-field">
            <span>Comentarios técnicos</span>
            <textarea name="notes" onChange={handleChange} rows="3" value={values.notes} />
          </label>
        </div>
        <div className="glass-modal-notice"><i className="fa-solid fa-paper-plane" /> Al enviar, la actividad quedará en revisión.</div>
        <div className="pm-modal-actions">
          <button className="pm-secondary-button" onClick={onClose} type="button">Cancelar</button>
          <button className="pm-primary-button" disabled={isSaving} type="submit">
            <i className={`fa-solid ${isSaving ? 'fa-spinner fa-spin' : 'fa-paper-plane'}`} />
            {isSaving ? 'Enviando…' : 'Guardar y enviar'}
          </button>
        </div>
      </form>
    </ModalBase>
  )
}

export { ActualizarEvidenciaModal }
