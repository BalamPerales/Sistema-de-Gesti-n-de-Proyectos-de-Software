import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { httpClient } from '../../api/httpClient.jsx'
import { ProjectKpiCard } from '../../components/pm/ProjectKpiCard.jsx'
import { useAuth } from '../../hooks/useAuth.jsx'
import { useCurrency } from '../../hooks/useCurrency.jsx'
import { unwrapApiResponse } from '../../utils/apiResponse.jsx'
import { formatNumber } from '../../utils/formatters.jsx'
import '../../styles/pm.css'

const emptySummary = {
  progress: 0,
  hoursConsumed: 0,
  hoursEstimated: 0,
  budgetExercised: 0,
  budget: 0,
  deliverablesPending: 0,
  hoursPending: 0,
  teamCount: 0,
}

const pickActiveBudget = (proyecto, presupuestos = []) => (
  proyecto?.presupuesto_vigente
  ?? presupuestos.find((p) => Boolean(p.es_vigente))
  ?? presupuestos.find((p) => ['autorizado', 'aprobado'].includes(String(p.estado ?? '').toLowerCase()))
  ?? presupuestos[0]
  ?? {}
)

const PmDashboard = () => {
  const { activeProjectId, activeProject } = useOutletContext()
  const { token } = useAuth()
  const { formatCurrency } = useCurrency()
  const [summary, setSummary] = useState(emptySummary)
  const [isLoading, setIsLoading] = useState(Boolean(activeProjectId))
  const [error, setError] = useState('')

  useEffect(() => {
    if (!activeProjectId || !token) return undefined

    let isMounted = true
    const loadSummary = async () => {
      setIsLoading(true)
      setError('')
      try {
        const payload = unwrapApiResponse(
          await httpClient.get(`/pm/proyectos/${encodeURIComponent(activeProjectId)}`),
        )
        const proyecto = payload?.proyecto ?? payload ?? {}
        const entregables = Array.isArray(proyecto.entregables) ? proyecto.entregables : []
        const miembros = Array.isArray(proyecto.miembros) ? proyecto.miembros : []
        const presupuestos = Array.isArray(proyecto.presupuestos) ? proyecto.presupuestos : []
        const presupuestoVigente = pickActiveBudget(proyecto, presupuestos)

        const partidasMo = Array.isArray(presupuestoVigente?.partidas_mano_obra)
          ? presupuestoVigente.partidas_mano_obra
          : Array.isArray(presupuestoVigente?.partidasManoObra)
            ? presupuestoVigente.partidasManoObra
            : []

        const hoursFromDeliverables = entregables.reduce(
          (acc, item) => acc + (Number(item.horas_estimadas ?? item.horasEstimadas) || 0),
          0,
        )
        const hoursFromBudget = partidasMo.reduce(
          (acc, part) => acc + (Number(part.horas_estimadas) || 0),
          0,
        )
        const hoursEstimated = hoursFromDeliverables > 0 ? hoursFromDeliverables : hoursFromBudget

        const hoursConsumed = entregables.reduce(
          (acc, item) => acc + (Number(item.horas_aprobadas ?? item.horas_consumidas) || 0),
          0,
        )
        const hoursPending = entregables.reduce(
          (acc, item) => acc + (Number(item.horas_pendientes) || 0),
          0,
        )
        const deliverablesPending = entregables.filter(
          (item) => !['aprobado', 'completado', 'validado'].includes(String(item.estado ?? '').toLowerCase()),
        ).length

        const budgetAmount = Number(
          presupuestoVigente?.precio_total_propuesta
          ?? presupuestoVigente?.costo_total_estimado
          ?? presupuestoVigente?.monto_total
          ?? presupuestoVigente?.presupuesto_total
          ?? 0,
        ) || 0

        const mappedSummary = {
          progress: Number(payload?.avance_general ?? proyecto.avance_general_validado ?? 0) || 0,
          hoursConsumed,
          hoursEstimated,
          budgetExercised: Number(payload?.total_gastado ?? proyecto.total_gastado ?? 0) || 0,
          budget: budgetAmount,
          deliverablesPending,
          hoursPending,
          teamCount: miembros.length,
        }

        if (isMounted) setSummary({ ...emptySummary, ...mappedSummary })
      } catch (requestError) {
        if (isMounted) setError(requestError.message || 'No se pudo cargar el resumen del proyecto.')
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }

    loadSummary()
    return () => {
      isMounted = false
    }
  }, [activeProjectId, token])

  const progress = Math.min(100, Math.max(0, Number(summary.progress) || 0))
  const hoursPercent = summary.hoursEstimated
    ? Math.min(100, summary.hoursConsumed / summary.hoursEstimated * 100)
    : 0
  const budgetPercent = summary.budget
    ? Math.min(100, summary.budgetExercised / summary.budget * 100)
    : 0

  return (
    <section className="pm-page">
      <header className="pm-page-header">
        <div>
          <span className="pm-eyebrow">RESUMEN DEL PROYECTO</span>
          <h1>Menú Principal</h1>
          <p>Seguimiento operativo y económico de {activeProject?.name ?? 'tu proyecto activo'}.</p>
        </div>
        <span className="pm-project-chip">
          <i aria-hidden="true" className="fa-solid fa-diagram-project" />
          {activeProject?.name ?? 'Selecciona un proyecto'}
        </span>
      </header>

      {error && <div className="pm-alert" role="alert">{error}</div>}
      {!activeProjectId && (
        <div className="pm-empty-state">Selecciona un proyecto activo en la barra superior para ver el resumen.</div>
      )}

      <div aria-busy={isLoading} className="pm-kpi-grid">
        <ProjectKpiCard
          helper="Promedio ponderado por horas estimadas"
          icon="fa-chart-line"
          title="Avance general"
          tone="blue"
          value={isLoading ? '—' : `${progress}%`}
        />
        <ProjectKpiCard
          helper={`${formatNumber(summary.hoursEstimated)} horas estimadas`}
          icon="fa-clock"
          title="Horas consumidas"
          tone="violet"
          value={isLoading ? '—' : `${formatNumber(summary.hoursConsumed)} h`}
        />
        <ProjectKpiCard
          helper={summary.budget ? `${budgetPercent.toFixed(1)}% del presupuesto` : 'Sin presupuesto asignado'}
          icon="fa-wallet"
          title="Presupuesto ejercido"
          tone="green"
          value={isLoading ? '—' : formatCurrency(summary.budgetExercised, 'MXN')}
        />
        <ProjectKpiCard
          helper={`${formatNumber(summary.teamCount)} integrantes asignados`}
          icon="fa-list-check"
          title="Entregables pendientes"
          tone="amber"
          value={isLoading ? '—' : formatNumber(summary.deliverablesPending)}
        />
      </div>

      <div className="pm-dashboard-grid">
        <section className="pm-panel pm-progress-panel">
          <div className="pm-panel-heading">
            <div>
              <span className="pm-eyebrow">ESTADO DEL PROYECTO</span>
              <h2>Avance y consumo</h2>
            </div>
            <span className="pm-status-pill"><i /> {activeProject?.status ?? 'En Curso'}</span>
          </div>
          <div className="pm-progress-block">
            <div className="pm-progress-label">
              <span>Avance estimado</span>
              <strong>{progress}%</strong>
            </div>
            <div aria-label={`Avance del proyecto ${progress}%`} className="pm-progress-track">
              <span style={{ width: `${progress}%` }} />
            </div>
          </div>
          <div className="pm-progress-block">
            <div className="pm-progress-label">
              <span>Horas aprobadas / estimadas</span>
              <strong>{formatNumber(summary.hoursConsumed)} / {formatNumber(summary.hoursEstimated)} h</strong>
            </div>
            <div aria-label={`Horas consumidas ${Math.round(hoursPercent)}%`} className="pm-progress-track pm-progress-track--violet">
              <span style={{ width: `${hoursPercent}%` }} />
            </div>
            <small>{formatNumber(summary.hoursPending)} h pendientes de validación no se consideran consumo aprobado.</small>
          </div>
          <div className="pm-progress-block">
            <div className="pm-progress-label">
              <span>Presupuesto ejercido</span>
              <strong>{formatCurrency(summary.budgetExercised, 'MXN')} / {formatCurrency(summary.budget, 'MXN')}</strong>
            </div>
            <div aria-label={`Presupuesto ejercido ${Math.round(budgetPercent)}%`} className="pm-progress-track pm-progress-track--green">
              <span style={{ width: `${budgetPercent}%` }} />
            </div>
          </div>
        </section>

        <section className="pm-panel pm-summary-panel">
          <div className="pm-panel-heading">
            <div>
              <span className="pm-eyebrow">SEGUIMIENTO</span>
              <h2>Actividad pendiente</h2>
            </div>
            <span aria-hidden="true" className="pm-panel-heading-icon">
              <i className="fa-solid fa-bell" />
            </span>
          </div>
          <div className="pm-summary-row">
            <span className="pm-summary-icon pm-summary-icon--amber"><i className="fa-solid fa-file-circle-check" /></span>
            <span><strong>{formatNumber(summary.deliverablesPending)} entregables</strong><small>Requieren completar o revisar</small></span>
            <span className="pm-summary-arrow">→</span>
          </div>
          <div className="pm-summary-row">
            <span className="pm-summary-icon pm-summary-icon--blue"><i className="fa-solid fa-hourglass-half" /></span>
            <span><strong>{formatNumber(summary.hoursPending)} horas</strong><small>Esperan validación del avance</small></span>
            <span className="pm-summary-arrow">→</span>
          </div>
          <div className="pm-summary-note">
            <i aria-hidden="true" className="fa-solid fa-circle-info" />
            Las métricas se actualizan al cambiar el proyecto activo.
          </div>
        </section>
      </div>
    </section>
  )
}

export { PmDashboard }