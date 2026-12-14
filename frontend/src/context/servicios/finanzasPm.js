const factoresComplejidad = {
  low: 1,
  medium: 1.1,
  high: 1.15,
  critical: 1.25,
}

const limitesPorcentajeExtra = {
  contingency: { min: 10, max: 20 },
  urgency: { min: 15, max: 25 },
  administrative: { min: 5, max: 5 },
}

const calcularEconomiaProyecto = ({
  resources = [],
  technologyCosts = [],
  complexity = 'low',
  contingencyEnabled = false,
  contingencyPercent = 10,
  urgencyEnabled = false,
  urgencyPercent = 15,
  administrativeEnabled = false,
  discountPercent = 0,
  recurringMonths = 1,
}) => {
  const complexityFactor = factoresComplejidad[complexity] ?? factoresComplejidad.low
  const laborCommercialMxn = resources.reduce((total, recurso) => (
    total + (Number(recurso.hours) || 0)
      * (Number(recurso.commercialRateMxn) || 0)
      * complexityFactor
  ), 0)
  const internalPayrollMxn = resources.reduce((total, recurso) => (
    total + (Number(recurso.hours) || 0) * (Number(recurso.internalRateMxn) || 0)
  ), 0)
  const technologyTotalMxn = technologyCosts.reduce((total, costo) => {
    const monto = Number(costo.amountMxn) || 0
    const meses = Number(costo.months ?? recurringMonths) || 0
    return total + (costo.frequency === 'monthly' ? monto * meses : monto)
  }, 0)
  const baseCostMxn = laborCommercialMxn + technologyTotalMxn
  const extras = [
    contingencyEnabled ? Number(contingencyPercent) || 0 : 0,
    urgencyEnabled ? Number(urgencyPercent) || 0 : 0,
    administrativeEnabled ? limitesPorcentajeExtra.administrative.max : 0,
  ]
  const extrasPercent = extras.reduce((total, porcentaje) => total + porcentaje, 0)
  const extrasMxn = baseCostMxn * extrasPercent / 100
  const discountMxn = baseCostMxn * (Number(discountPercent) || 0) / 100
  const subtotalMxn = Math.max(0, baseCostMxn + extrasMxn - discountMxn)
  const vatMxn = subtotalMxn * 0.16
  const totalMxn = subtotalMxn + vatMxn
  const internalCostMxn = internalPayrollMxn + technologyTotalMxn
  const netProfitMxn = subtotalMxn - internalCostMxn

  return {
    complexityFactor,
    laborCommercialMxn,
    internalPayrollMxn,
    technologyTotalMxn,
    baseCostMxn,
    extrasPercent,
    extrasMxn,
    discountMxn,
    subtotalMxn,
    vatMxn,
    totalMxn,
    advanceMxn: totalMxn * 0.3,
    internalCostMxn,
    netProfitMxn,
    marginPercent: subtotalMxn > 0 ? netProfitMxn / subtotalMxn * 100 : 0,
  }
}

const requiereJustificacionEconomica = ({ extrasPercent = 0, discountPercent = 0 }) => (
  Number(extrasPercent) > 30 || Number(discountPercent) > 15
)

export {
  calcularEconomiaProyecto,
  limitesPorcentajeExtra,
  requiereJustificacionEconomica,
  calcularEconomiaProyecto as calculateProjectEconomy,
  limitesPorcentajeExtra as extraPercentageLimits,
  requiereJustificacionEconomica as requiresEconomyJustification,
}
