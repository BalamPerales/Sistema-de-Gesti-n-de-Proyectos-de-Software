import { useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import Swal from 'sweetalert2'
import { httpClient } from '../../api/httpClient.jsx'
import { useForm } from '../../hooks/useForm.jsx'
import { useCurrency } from '../../hooks/useCurrency.jsx'
import { calculateProjectEconomy, extraPercentageLimits, requiresEconomyJustification } from '../../utils/pmFinance.jsx'
import { unwrapApiResponse } from '../../utils/apiResponse.jsx'
import '../../styles/pm.css'

const initialScenario = {
  complexity: 'low',
  contingencyEnabled: false,
  contingencyPercent: 10,
  urgencyEnabled: false,
  urgencyPercent: 15,
  administrativeEnabled: false,
  discountPercent: 0,
  recurringMonths: 1,
  justification: '',
}

const complexityLabels = {
  low: 'Baja · 0%',
  medium: 'Media · +10%',
  high: 'Alta · +15%',
  critical: 'Crítica · +25%',
}

const complexityToMargin = {
  low: 20,
  medium: 25,
  high: 30,
  critical: 35,
}

const EconomySimulator = () => {
  const { activeProjectId, activeProject } = useOutletContext()
  const isProjectClosed = ['cerrado', 'cancelado'].includes(
    String(activeProject?.status ?? activeProject?.estado ?? '').toLowerCase(),
  )
  const { currency, formatCurrency } = useCurrency()
  const { values, errors, handleChange, setFieldValue, reset, validate } = useForm(initialScenario, {
    justification: { minLength: 10 },
  })
  const [resources, setResources] = useState([])
  const [catalogProfiles, setCatalogProfiles] = useState([])
  const [technologyCosts, setTechnologyCosts] = useState([])
  const [latestBudget, setLatestBudget] = useState(null)
  const [totalSpent, setTotalSpent] = useState(0)
  const [isLoading, setIsLoading] = useState(Boolean(activeProjectId))
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!activeProjectId) return undefined

    let isMounted = true
    const loadEconomy = async () => {
      setIsLoading(true)
      setError('')
      try {
        const [budgetsRes, projectRes, catalogsRes] = await Promise.allSettled([
          httpClient.get(`/pm/proyectos/${encodeURIComponent(activeProjectId)}/presupuestos`),
          httpClient.get(`/pm/proyectos/${encodeURIComponent(activeProjectId)}`),
          httpClient.get('/pm/catalogos'),
        ])
        if (!isMounted) return

        if (budgetsRes.status === 'rejected') {
          throw budgetsRes.reason
        }

        const budgetPayload = unwrapApiResponse(budgetsRes.value)
        const budgets = Array.isArray(budgetPayload?.presupuestos) ? budgetPayload.presupuestos : []
        const vigente = budgets.find((item) => item.es_vigente) ?? budgets[0] ?? null
        setLatestBudget(vigente)
        setTotalSpent(Number(budgetPayload?.total_gastado ?? 0) || 0)

        let profiles = []
        if (catalogsRes.status === 'fulfilled') {
          const catData = unwrapApiResponse(catalogsRes.value)
          profiles = Array.isArray(catData?.perfiles_profesionales)
            ? catData.perfiles_profesionales
            : Array.isArray(catData?.perfiles) ? catData.perfiles : []
          setCatalogProfiles(profiles)
        }

        let members = []
        if (projectRes.status === 'fulfilled') {
          const projData = unwrapApiResponse(projectRes.value)
          const proyecto = projData?.proyecto ?? projData ?? {}
          members = Array.isArray(proyecto.miembros) ? proyecto.miembros : []
        }

        const defaultProfileId = profiles[0]?.id ?? 1

        if (vigente) {
          const partidasMo = Array.isArray(vigente.partidas_mano_obra)
            ? vigente.partidas_mano_obra
            : Array.isArray(vigente.partidasManoObra) ? vigente.partidasManoObra : []

          const nextResources = partidasMo.length
            ? partidasMo.map((part) => ({
              id: part.id ?? part.perfil_profesional_id,
              profileId: part.perfil_profesional_id ?? defaultProfileId,
              profile: part.perfil_profesional?.nombre ?? part.perfilProfesional?.nombre ?? 'Perfil técnico',
              name: part.perfil_profesional?.codigo ?? part.perfilProfesional?.codigo ?? 'Partida MO',
              hours: Number(part.horas_estimadas ?? 0) || 0,
              commercialRateMxn: Number(part.tarifa_hora_aplicada ?? 0) || 0,
              internalRateMxn: Number(part.tarifa_hora_aplicada ?? 0) || 0,
              currency: part.moneda_original ?? vigente.moneda ?? 'MXN',
              exchangeRate: Number(part.tipo_cambio ?? 1) || 1,
            }))
            : members.map((member) => ({
              id: member.id,
              profileId: member.perfil_profesional_id ?? defaultProfileId,
              profile: member.perfil_profesional?.nombre ?? member.rol_en_proyecto ?? 'Integrante',
              name: member.usuario?.nombre ?? member.usuario?.name ?? 'Sin nombre',
              hours: Number(member.horas_asignadas ?? 0) || 0,
              commercialRateMxn: Number(member.tarifa_hora ?? 0) || 0,
              internalRateMxn: Number(member.tarifa_hora ?? 0) || 0,
              currency: 'MXN',
              exchangeRate: 1,
            }))

          const partidasCosto = Array.isArray(vigente.partidas_costo)
            ? vigente.partidas_costo
            : Array.isArray(vigente.partidasCosto) ? vigente.partidasCosto : []

          const nextCosts = partidasCosto.map((cost) => ({
            id: cost.id ?? `cost-${Math.random()}`,
            name: cost.concepto ?? cost.nombre ?? '',
            amountMxn: Number(cost.precio_unitario ?? cost.importe_original ?? cost.total_convertido ?? 0) || 0,
            frequency: cost.frecuencia === 'mensual' ? 'monthly' : 'one_time',
            months: Number(cost.meses ?? 1) || 1,
            category: cost.categoria ?? 'directo',
          }))

          const contPct = Number(vigente.porcentaje_contingencias ?? 0) || 0
          setResources(nextResources)
          setTechnologyCosts(nextCosts)
          reset({
            ...initialScenario,
            complexity: 'low',
            contingencyEnabled: contPct > 0,
            contingencyPercent: contPct > 0 ? contPct : 10,
            justification: vigente.supuestos ?? '',
          })
        } else {
          const nextResources = members.map((member) => ({
            id: member.id,
            profileId: member.perfil_profesional_id ?? defaultProfileId,
            profile: member.perfil_profesional?.nombre ?? member.rol_en_proyecto ?? 'Integrante',
            name: member.usuario?.nombre ?? member.usuario?.name ?? 'Sin nombre',
            hours: Number(member.horas_asignadas ?? 0) || 0,
            commercialRateMxn: Number(member.tarifa_hora ?? 0) || 0,
            internalRateMxn: Number(member.tarifa_hora ?? 0) || 0,
            currency: 'MXN',
            exchangeRate: 1,
          }))
          setResources(nextResources)
          setTechnologyCosts([])
          reset(initialScenario)
        }
      } catch (requestError) {
        if (isMounted) setError(requestError.message || 'No se pudo cargar el simulador económico.')
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }

    loadEconomy()
    return () => {
      isMounted = false
    }
  }, [activeProjectId, reset])

  const calculation = useMemo(() => calculateProjectEconomy({
    resources,
    technologyCosts,
    complexity: values.complexity,
    contingencyEnabled: values.contingencyEnabled,
    contingencyPercent: values.contingencyPercent,
    urgencyEnabled: values.urgencyEnabled,
    urgencyPercent: values.urgencyPercent,
    administrativeEnabled: values.administrativeEnabled,
    discountPercent: values.discountPercent,
    recurringMonths: values.recurringMonths,
  }), [resources, technologyCosts, values])

  const justificationRequired = requiresEconomyJustification({
    extrasPercent: calculation.extrasPercent,
    discountPercent: values.discountPercent,
  })

  const updateResourceHours = (memberId, hoursValue) => {
    setResources((current) => current.map((resource) => (
      resource.id === memberId ? { ...resource, hours: hoursValue } : resource
    )))
  }

  const updateTechnologyCost = (costId, field, value) => {
    setTechnologyCosts((current) => current.map((cost) => (
      cost.id === costId ? { ...cost, [field]: value } : cost
    )))
  }

  const addTechnologyCost = () => {
    setTechnologyCosts((current) => [
      ...current,
      {
        id: `tech-new-${Date.now()}`,
        name: '',
        amountMxn: '',
        frequency: 'one_time',
        months: Number(values.recurringMonths) || 1,
        category: 'directo',
      },
    ])
  }

  const removeTechnologyCost = (costId) => {
    setTechnologyCosts((current) => current.filter((cost) => cost.id !== costId))
  }

  const validateScenario = async () => {
    if (values.contingencyEnabled
      && (Number(values.contingencyPercent) < extraPercentageLimits.contingency.min
        || Number(values.contingencyPercent) > extraPercentageLimits.contingency.max)) {
      await Swal.fire({
        icon: 'warning',
        title: 'Contingencia fuera de rango',
        text: 'La contingencia debe estar entre 10% y 20%.',
        confirmButtonText: 'Entendido',
      })
      return false
    }
    if (values.urgencyEnabled
      && (Number(values.urgencyPercent) < extraPercentageLimits.urgency.min
        || Number(values.urgencyPercent) > extraPercentageLimits.urgency.max)) {
      await Swal.fire({
        icon: 'warning',
        title: 'Urgencia fuera de rango',
        text: 'El cargo de urgencia debe estar entre 15% y 25%.',
        confirmButtonText: 'Entendido',
      })
      return false
    }
    if (Number(values.discountPercent) < 0 || Number(values.discountPercent) > 100) {
      await Swal.fire({
        icon: 'warning',
        title: 'Descuento inválido',
        text: 'El descuento debe estar entre 0% y 100%.',
        confirmButtonText: 'Entendido',
      })
      return false
    }
    if (!Number.isInteger(Number(values.recurringMonths)) || Number(values.recurringMonths) < 1
      || resources.some((resource) => !Number.isFinite(Number(resource.hours)) || Number(resource.hours) < 0)
      || technologyCosts.some((cost) => !String(cost.name).trim()
        || !Number.isFinite(Number(cost.amountMxn))
        || Number(cost.amountMxn) < 0
        || (cost.frequency === 'monthly'
          && (!Number.isInteger(Number(cost.months ?? values.recurringMonths))
            || Number(cost.months ?? values.recurringMonths) < 1)))) {
      await Swal.fire({
        icon: 'warning',
        title: 'Revisa los conceptos',
        text: 'Completa cada concepto, usa importes y horas no negativos, y especifica meses enteros mayores a cero para costos recurrentes.',
        confirmButtonText: 'Entendido',
      })
      return false
    }
    if (justificationRequired && (!validate() || values.justification.trim().length < 10)) {
      await Swal.fire({
        icon: 'warning',
        title: 'Justificación obligatoria',
        text: 'Escribe al menos 10 caracteres para justificar extras superiores al 30% o descuentos mayores al 15%.',
        confirmButtonText: 'Entendido',
      })
      return false
    }
    return true
  }

  const handleSaveScenario = async () => {
    if (isProjectClosed) {
      await Swal.fire({
        icon: 'warning',
        title: 'Proyecto cerrado',
        text: 'No se pueden guardar cambios en el simulador de un proyecto cerrado.',
        confirmButtonText: 'Entendido',
      })
      return
    }
    if (!activeProjectId || !(await validateScenario())) return

    const fallbackProfileId = catalogProfiles[0]?.id ?? 1
    const laborRows = resources.length
      ? resources.map((resource) => ({
        perfil_profesional_id: resource.profileId || fallbackProfileId,
        horas_estimadas: Number(resource.hours) || 0,
        tarifa_hora_aplicada: Number(resource.commercialRateMxn) || 0,
        moneda_original: resource.currency || 'MXN',
        tipo_cambio: Number(resource.exchangeRate) || 1,
      }))
      : [{
        perfil_profesional_id: fallbackProfileId,
        horas_estimadas: 1,
        tarifa_hora_aplicada: 0,
        moneda_original: 'MXN',
        tipo_cambio: 1,
      }]

    const costRows = technologyCosts.map((cost) => {
      const qty = cost.frequency === 'monthly'
        ? (Number(cost.months ?? values.recurringMonths) || 1)
        : 1
      return {
        concepto: String(cost.name).trim(),
        categoria: cost.category || 'directo',
        tipo_calculo: 'fijo',
        cantidad: qty,
        precio_unitario: Number(cost.amountMxn) || 0,
        moneda_original: 'MXN',
        tipo_cambio: 1,
      }
    })

    const contingencyPct = values.contingencyEnabled ? (Number(values.contingencyPercent) || 0) : 0
    const marginPct = complexityToMargin[values.complexity] ?? 20

    setIsSaving(true)
    setError('')
    try {
      const saved = unwrapApiResponse(await httpClient.post(
        `/pm/proyectos/${encodeURIComponent(activeProjectId)}/presupuestos`,
        {
          moneda: 'MXN',
          porcentaje_contingencias: contingencyPct,
          modo_precio: 'margen_venta',
          porcentaje_margen: marginPct,
          tratamiento_fiscal: 'IVA 16%',
          porcentaje_impuestos: 16,
          supuestos: values.justification.trim() || null,
          partidas_mano_obra: laborRows,
          partidas_costo: costRows,
        },
      ))
      if (saved?.presupuesto) {
        setLatestBudget(saved.presupuesto)
      }
      await Swal.fire({
        icon: 'success',
        title: 'Simulación guardada',
        text: saved?.message || 'El escenario quedó guardado como nueva versión de presupuesto.',
        timer: 1700,
        showConfirmButton: false,
      })
    } catch (requestError) {
      setError(requestError.message || 'No se pudo guardar la simulación.')
      await Swal.fire({
        icon: 'error',
        title: 'No se pudo guardar',
        text: requestError.message || 'Intenta de nuevo más tarde.',
        confirmButtonText: 'Aceptar',
      })
    } finally {
      setIsSaving(false)
    }
  }

  const updateToggle = (field) => (event) => setFieldValue(field, event.target.checked)

  return (
    <section className="pm-page">
      <header className="pm-page-header">
        <div>
          <span className="pm-eyebrow">PLANEACIÓN FINANCIERA</span>
          <h1>Economía y Simulador</h1>
          <p>Estima costos, impuestos, anticipo y rentabilidad de {activeProject?.name ?? 'tu proyecto'}.</p>
        </div>
        <span className="pm-count-chip">
          <i className="fa-solid fa-coins" /> Valores base MXN · Vista {currency}
          {latestBudget?.numero_version ? ` · Presupuesto v${latestBudget.numero_version}` : ''}
          {totalSpent > 0 ? ` · Gastado: ${formatCurrency(totalSpent, 'MXN')}` : ''}
        </span>
      </header>

      {isProjectClosed && (
        <div className="pm-closed-notice" role="status">
          <i className="fa-solid fa-lock" /> El proyecto está cerrado; el simulador económico está en modo de solo lectura.
        </div>
      )}
      {error && <div className="pm-alert" role="alert">{error}</div>}
      <div className="pm-economy-layout">
        <div className="pm-economy-form-column">
          <fieldset className="pm-economy-fieldset" disabled={isProjectClosed}>
          <section className="pm-panel pm-economy-panel">
            <div className="pm-panel-heading">
              <div><span className="pm-eyebrow">COSTO DE MANO DE OBRA</span><h2>Perfiles y horas estimadas</h2></div>
            </div>
            {resources.length ? (
              <div className="pm-resource-list">
                {resources.map((resource) => (
                  <div className="pm-resource-row" key={resource.id}>
                    <div className="pm-resource-profile">
                      <strong>{resource.profile}</strong>
                      <small>{resource.name} · Comercial {formatCurrency(resource.commercialRateMxn, 'MXN')}/h</small>
                    </div>
                    <label className="pm-compact-field">
                      <span>Horas</span>
                      <input min="0" onChange={(event) => updateResourceHours(resource.id, event.target.value)} type="number" value={resource.hours} />
                    </label>
                  </div>
                ))}
              </div>
            ) : <p className="pm-empty-inline">Asigna perfiles técnicos en Proyectos y Equipos para estimar la mano de obra.</p>}
            <label className="pm-form-field pm-complexity-field">
              <span>Factor de complejidad</span>
              <select name="complexity" onChange={handleChange} value={values.complexity}>
                {Object.entries(complexityLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
            </label>
          </section>

          <section className="pm-panel pm-economy-panel">
            <div className="pm-panel-heading">
              <div><span className="pm-eyebrow">COSTOS TECNOLÓGICOS</span><h2>Licencias, servicios e infraestructura</h2></div>
              <button className="pm-secondary-button pm-small-button" onClick={addTechnologyCost} type="button">
                <i className="fa-solid fa-plus" /> Agregar costo
              </button>
            </div>
            <label className="pm-form-field pm-months-field">
              <span>Duración predeterminada para nuevos costos recurrentes (meses)</span>
              <input min="1" name="recurringMonths" onChange={handleChange} type="number" value={values.recurringMonths} />
            </label>
            <div className="pm-technology-list">
              {technologyCosts.map((cost) => (
                <div className="pm-technology-row" key={cost.id}>
                  <label className="pm-compact-field pm-technology-name">
                    <span>Concepto</span>
                    <input onChange={(event) => updateTechnologyCost(cost.id, 'name', event.target.value)} placeholder="Nombre del costo" value={cost.name} />
                  </label>
                  <label className="pm-compact-field">
                    <span>Importe (MXN)</span>
                    <input min="0" onChange={(event) => updateTechnologyCost(cost.id, 'amountMxn', event.target.value)} type="number" value={cost.amountMxn} />
                  </label>
                  <label className="pm-compact-field">
                    <span>Frecuencia</span>
                    <select onChange={(event) => updateTechnologyCost(cost.id, 'frequency', event.target.value)} value={cost.frequency}>
                      <option value="one_time">Pago único</option>
                      <option value="monthly">Mensual</option>
                    </select>
                  </label>
                  <label className="pm-compact-field">
                    <span>Meses</span>
                    <input
                      disabled={cost.frequency !== 'monthly'}
                      min="1"
                      onChange={(event) => updateTechnologyCost(cost.id, 'months', event.target.value)}
                      type="number"
                      value={cost.months ?? values.recurringMonths}
                    />
                  </label>
                  <button aria-label={`Eliminar ${cost.name || 'costo'}`} className="pm-icon-button pm-icon-button--danger" onClick={() => removeTechnologyCost(cost.id)} type="button">
                    <i className="fa-solid fa-trash" />
                  </button>
                </div>
              ))}
              {!technologyCosts.length && <p className="pm-empty-inline">Agrega costos tecnológicos para incluirlos en el cálculo.</p>}
            </div>
          </section>

          <section className="pm-panel pm-economy-panel">
            <div className="pm-panel-heading">
              <div><span className="pm-eyebrow">AJUSTES COMERCIALES</span><h2>Extras y descuentos</h2></div>
            </div>
            <div className="pm-extra-options">
              <label className={`pm-extra-option${values.contingencyEnabled ? ' pm-extra-option--active' : ''}`}>
                <input checked={values.contingencyEnabled} onChange={updateToggle('contingencyEnabled')} type="checkbox" />
                <span className="pm-extra-copy"><strong>Contingencia / Riesgo</strong><small>Entre 10% y 20%</small></span>
                <input
                  aria-label="Porcentaje de contingencia"
                  disabled={!values.contingencyEnabled}
                  max="20"
                  min="10"
                  name="contingencyPercent"
                  onChange={handleChange}
                  type="number"
                  value={values.contingencyPercent}
                />
              </label>
              <label className={`pm-extra-option${values.urgencyEnabled ? ' pm-extra-option--active' : ''}`}>
                <input checked={values.urgencyEnabled} onChange={updateToggle('urgencyEnabled')} type="checkbox" />
                <span className="pm-extra-copy"><strong>Urgencia / Fast-Track</strong><small>Entre 15% y 25%</small></span>
                <input
                  aria-label="Porcentaje de urgencia"
                  disabled={!values.urgencyEnabled}
                  max="25"
                  min="15"
                  name="urgencyPercent"
                  onChange={handleChange}
                  type="number"
                  value={values.urgencyPercent}
                />
              </label>
              <label className={`pm-extra-option${values.administrativeEnabled ? ' pm-extra-option--active' : ''}`}>
                <input checked={values.administrativeEnabled} onChange={updateToggle('administrativeEnabled')} type="checkbox" />
                <span className="pm-extra-copy"><strong>Gastos administrativos</strong><small>Porcentaje fijo de 5%</small></span>
                <span className="pm-fixed-percent">5%</span>
              </label>
            </div>
            <label className="pm-form-field pm-discount-field">
              <span>Descuento comercial (%)</span>
              <input max="100" min="0" name="discountPercent" onChange={handleChange} type="number" value={values.discountPercent} />
            </label>
            {justificationRequired && (
              <label className="pm-form-field pm-justification-field">
                <span>Justificación obligatoria</span>
                <textarea
                  aria-invalid={Boolean(errors.justification)}
                  name="justification"
                  onChange={handleChange}
                  placeholder="Explica el motivo comercial de los extras o del descuento…"
                  rows="3"
                  value={values.justification}
                />
                {errors.justification && <small className="pm-field-error">{errors.justification}</small>}
                <small>Requerida cuando los extras superan 30% o el descuento supera 15%.</small>
              </label>
            )}
          </section>
          <button className="pm-primary-button pm-save-scenario" disabled={isLoading || isSaving || !activeProjectId || isProjectClosed} onClick={handleSaveScenario} type="button">
            <i className={`fa-solid ${isSaving ? 'fa-spinner fa-spin' : 'fa-floppy-disk'}`} />
            {isSaving ? 'Guardando simulación…' : 'Guardar escenario'}
          </button>
          </fieldset>
        </div>

        <aside className="pm-economy-results">
          <section aria-busy={isLoading} className="pm-panel pm-total-panel">
            <span className="pm-eyebrow">COTIZACIÓN ESTIMADA</span>
            <span className="pm-total-label">Total con IVA</span>
            <strong className="pm-total-value">{isLoading ? '—' : formatCurrency(calculation.totalMxn, 'MXN')}</strong>
            <span className="pm-total-converted">Total en {currency}: {formatCurrency(calculation.totalMxn, 'MXN')}</span>
            <div className="pm-total-divider" />
            <div className="pm-result-line"><span>Costo base</span><strong>{formatCurrency(calculation.baseCostMxn, 'MXN')}</strong></div>
            <div className="pm-result-line"><span>Extras ({calculation.extrasPercent}%)</span><strong>{formatCurrency(calculation.extrasMxn, 'MXN')}</strong></div>
            <div className="pm-result-line"><span>Descuento ({Number(values.discountPercent) || 0}%)</span><strong className="pm-value-negative">−{formatCurrency(calculation.discountMxn, 'MXN')}</strong></div>
            <div className="pm-result-line"><span>Subtotal</span><strong>{formatCurrency(calculation.subtotalMxn, 'MXN')}</strong></div>
            <div className="pm-result-line"><span>IVA (16%)</span><strong>{formatCurrency(calculation.vatMxn, 'MXN')}</strong></div>
            <div className="pm-result-line pm-result-line--total"><span>Total</span><strong>{formatCurrency(calculation.totalMxn, 'MXN')}</strong></div>
            <div className="pm-advance-callout">
              <span><i className="fa-solid fa-hand-holding-dollar" /> Anticipo mínimo obligatorio (30%)</span>
              <strong>{formatCurrency(calculation.advanceMxn, 'MXN')}</strong>
            </div>
          </section>

          <section className="pm-panel pm-profit-panel">
            <div className="pm-panel-heading">
              <div><span className="pm-eyebrow">ANÁLISIS DE RENTABILIDAD</span><h2>Doble tarifa</h2></div>
              <span className="pm-profit-icon"><i className="fa-solid fa-scale-balanced" /></span>
            </div>
            <div className="pm-result-line"><span>Ingreso comercial (subtotal)</span><strong>{formatCurrency(calculation.subtotalMxn, 'MXN')}</strong></div>
            <div className="pm-result-line"><span>Nómina interna estimada</span><strong>{formatCurrency(calculation.internalPayrollMxn, 'MXN')}</strong></div>
            <div className="pm-result-line"><span>Costos tecnológicos</span><strong>{formatCurrency(calculation.technologyTotalMxn, 'MXN')}</strong></div>
            <div className="pm-profit-total">
              <span>Utilidad neta estimada</span>
              <strong className={calculation.netProfitMxn < 0 ? 'pm-value-negative' : ''}>{formatCurrency(calculation.netProfitMxn, 'MXN')}</strong>
              <small>Margen estimado: {calculation.marginPercent.toFixed(1)}% · IVA excluido</small>
            </div>
            <p className="pm-finance-note">
              La nómina interna usa horas estimadas × tarifa interna. Costos y cálculos base se guardan en MXN; la vista actual es {currency}.
            </p>
          </section>
        </aside>
      </div>
    </section>
  )
}

export { EconomySimulator }