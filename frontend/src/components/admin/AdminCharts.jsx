const roleColors = ['#60a5fa', '#a78bfa', '#34d399', '#fbbf24']

const WeeklyActivityChart = ({ data }) => {
  const width = 560
  const height = 220
  const chartLeft = 34
  const chartRight = 540
  const chartTop = 18
  const chartBottom = 174
  const maxCount = Math.max(1, ...data.map((entry) => entry.count))
  const points = data.map((entry, index) => {
    const x = chartLeft + index * ((chartRight - chartLeft) / Math.max(data.length - 1, 1))
    const y = chartBottom - (entry.count / maxCount) * (chartBottom - chartTop)
    return { ...entry, x, y }
  })
  const path = points.map((point, index) => `${index ? 'L' : 'M'} ${point.x} ${point.y}`).join(' ')
  const areaPath = points.length ? `${path} L ${chartRight} ${chartBottom} L ${chartLeft} ${chartBottom} Z` : ''

  return (
    <section aria-labelledby="weekly-activity-title" className="admin-panel admin-chart-panel">
      <div className="admin-panel-heading">
        <div>
          <span className="admin-eyebrow">ÚLTIMOS 7 DÍAS</span>
          <h2 id="weekly-activity-title">Actividad Semanal</h2>
        </div>
        <span className="chart-heading-icon"><i aria-hidden="true" className="fa-solid fa-chart-line" /></span>
      </div>
      <div className="admin-chart-scroll">
        <svg
          aria-labelledby="weekly-chart-label weekly-chart-description"
          className="weekly-chart"
          role="img"
          viewBox={`0 0 ${width} ${height}`}
        >
          <title id="weekly-chart-label">Actividad registrada durante los últimos siete días</title>
          <desc id="weekly-chart-description">
            {data.map((entry) => `${entry.day}: ${entry.count} registros`).join('. ')}
          </desc>
          <defs>
            <linearGradient id="activity-area-gradient" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.01" />
            </linearGradient>
          </defs>
          {[0, 1, 2, 3].map((line) => {
            const y = chartTop + line * ((chartBottom - chartTop) / 3)
            return <line key={line} x1={chartLeft} x2={chartRight} y1={y} y2={y} className="chart-grid-line" />
          })}
          {points.length > 0 && <path d={areaPath} fill="url(#activity-area-gradient)" />}
          {points.length > 0 && <path d={path} className="weekly-chart-line" />}
          {points.map((point) => (
            <g key={point.date}>
              <circle className="weekly-chart-point" cx={point.x} cy={point.y} r="4" />
              <text className="chart-x-label" textAnchor="middle" x={point.x} y="202">{point.day}</text>
              <text className="chart-value-label" textAnchor="middle" x={point.x} y={point.y - 12}>
                {point.count}
              </text>
            </g>
          ))}
        </svg>
      </div>
    </section>
  )
}

const RoleDistributionChart = ({ data }) => {
  const radius = 68
  const circumference = 2 * Math.PI * radius
  const total = data.reduce((sum, role) => sum + role.count, 0)
  const segments = data.map((role, index) => ({
    role,
    segmentLength: total ? (role.count / total) * circumference : 0,
    strokeDashoffset: -data
      .slice(0, index)
      .reduce((sum, previousRole) => sum + (total ? (previousRole.count / total) * circumference : 0), 0),
  }))

  return (
    <section aria-labelledby="role-distribution-title" className="admin-panel admin-chart-panel">
      <div className="admin-panel-heading">
        <div>
          <span className="admin-eyebrow">CUENTAS ACTIVAS</span>
          <h2 id="role-distribution-title">Distribución de Roles</h2>
        </div>
        <span className="chart-heading-icon"><i aria-hidden="true" className="fa-solid fa-users" /></span>
      </div>
      <div className="role-chart-layout">
        <svg
          aria-labelledby="role-chart-label role-chart-description"
          className="role-chart"
          role="img"
          viewBox="0 0 180 180"
        >
          <title id="role-chart-label">Distribución de usuarios activos por rol</title>
          <desc id="role-chart-description">
            {data.map((role) => `${role.label}: ${role.percentage}%`).join('. ')}
          </desc>
          <circle className="role-chart-track" cx="90" cy="90" r={radius} />
          {segments.map(({ role, segmentLength, strokeDashoffset }, index) => (
            <circle
              className="role-chart-segment"
              cx="90"
              cy="90"
              key={role.role}
              r={radius}
              stroke={roleColors[index % roleColors.length]}
              strokeDasharray={`${segmentLength} ${circumference - segmentLength}`}
              strokeDashoffset={strokeDashoffset}
              transform="rotate(-90 90 90)"
            />
          ))}
          <text className="role-chart-total" textAnchor="middle" x="90" y="87">{total}</text>
          <text className="role-chart-caption" textAnchor="middle" x="90" y="106">usuarios</text>
        </svg>
        <ul className="role-chart-legend">
          {data.map((role, index) => (
            <li key={role.role}>
              <span className="role-legend-dot" style={{ backgroundColor: roleColors[index % roleColors.length] }} />
              <span className="role-legend-label">{role.label}</span>
              <strong>{role.percentage}%</strong>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

const AdminCharts = ({ weeklyActivity, roleDistribution }) => (
  <div className="admin-chart-grid">
    <WeeklyActivityChart data={weeklyActivity} />
    <RoleDistributionChart data={roleDistribution} />
  </div>
)

export { AdminCharts }
