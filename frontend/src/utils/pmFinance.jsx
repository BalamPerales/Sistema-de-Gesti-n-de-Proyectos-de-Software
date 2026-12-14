const complexityFactors = {
  low: 1,
  medium: 1.1,
  high: 1.15,
  critical: 1.25,
}

const extraLimits = {
  contingency: { min: 10, max: 20 },
  urgency: { min: 15, max: 25 },
  administrative: { min: 5, max: 5 },
}

const calculateProjectEconomy = ({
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
  const complexityFactor = complexityFactors[complexity] ?? complexityFactors.low
  const laborCommercialMxn = resources.reduce((total, resource) => (
    total + (Number(resource.hours) || 0)
      * (Number(resource.commercialRateMxn) || 0)
      * complexityFactor
  ), 0)
  const internalPayrollMxn = resources.reduce((total, resource) => (
    total + (Number(resource.hours) || 0) * (Number(resource.internalRateMxn) || 0)
  ), 0)
  const technologyTotalMxn = technologyCosts.reduce((total, cost) => {
    const amount = Number(cost.amountMxn) || 0
    const months = Number(cost.months ?? recurringMonths) || 0
    return total + (cost.frequency === 'monthly' ? amount * months : amount)
  }, 0)
  const baseCostMxn = laborCommercialMxn + technologyTotalMxn
  const extras = [
    contingencyEnabled ? Number(contingencyPercent) || 0 : 0,
    urgencyEnabled ? Number(urgencyPercent) || 0 : 0,
    administrativeEnabled ? extraLimits.administrative.max : 0,
  ]
  const extrasPercent = extras.reduce((total, percentage) => total + percentage, 0)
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

const requiresEconomyJustification = ({ extrasPercent = 0, discountPercent = 0 }) => (
  Number(extrasPercent) > 30 || Number(discountPercent) > 15
)

const extraPercentageLimits = extraLimits

export { calculateProjectEconomy, extraPercentageLimits, requiresEconomyJustification }
