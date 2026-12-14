const coloresRol = ['#073B27', '#8AD82B', '#F59E0B', '#7C3AED']

const GraficaActividadSemanal = ({ datos }) => {
  const ancho = 560
  const alto = 220
  const izquierda = 34
  const derecha = 540
  const arriba = 22
  const abajo = 174
  const maximoConteo = Math.max(1, ...datos.map((registro) => registro.count))
  const puntos = datos.map((registro, indice) => {
    const x = izquierda + indice * ((derecha - izquierda) / Math.max(datos.length - 1, 1))
    const y = abajo - (registro.count / maximoConteo) * (abajo - arriba)
    return { ...registro, x, y }
  })
  const trazoLinea = puntos.map((punto, indice) => `${indice ? 'L' : 'M'} ${punto.x} ${punto.y}`).join(' ')
  const trazoArea = puntos.length ? `${trazoLinea} L ${derecha} ${abajo} L ${izquierda} ${abajo} Z` : ''

  return (
    <section aria-labelledby="titulo-actividad-semanal" className="admin-panel admin-chart-panel">
      <div className="admin-panel-heading">
        <div>
          <span className="admin-eyebrow">ÚLTIMOS 7 DÍAS</span>
          <h2 id="titulo-actividad-semanal">Actividad Semanal</h2>
        </div>
        <span className="chart-heading-icon"><i aria-hidden="true" className="fa-solid fa-chart-line" /></span>
      </div>
      <div className="admin-chart-scroll">
        <svg
          aria-labelledby="etiqueta-grafica-semanal descripcion-grafica-semanal"
          className="weekly-chart"
          role="img"
          viewBox={`0 0 ${ancho} ${alto}`}
        >
          <title id="etiqueta-grafica-semanal">Actividad registrada durante los últimos siete días</title>
          <desc id="descripcion-grafica-semanal">
            {datos.map((registro) => `${registro.day}: ${registro.count} registros`).join('. ')}
          </desc>
          <defs>
            <linearGradient id="gradiente-area-actividad" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#16A34A" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#A8F046" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          {[0, 1, 2, 3].map((linea) => {
            const y = arriba + linea * ((abajo - arriba) / 3)
            return <line className="chart-grid-line" key={linea} x1={izquierda} x2={derecha} y1={y} y2={y} />
          })}
          {puntos.map((punto) => (
            <rect
              className="weekly-chart-col"
              height={Math.max(2, abajo - punto.y)}
              key={`barra-${punto.date}`}
              rx="5"
              width="20"
              x={punto.x - 10}
              y={punto.y}
            />
          ))}
          {puntos.length > 0 && <path d={trazoArea} fill="url(#gradiente-area-actividad)" />}
          {puntos.length > 0 && <path className="weekly-chart-line" d={trazoLinea} />}
          {puntos.map((punto) => (
            <g key={punto.date}>
              <circle className="weekly-chart-point" cx={punto.x} cy={punto.y} r="4.5" />
              <text className="chart-x-label" textAnchor="middle" x={punto.x} y="202">{punto.day}</text>
              <text className="chart-value-label" textAnchor="middle" x={punto.x} y={punto.y - 11}>
                {punto.count}
              </text>
            </g>
          ))}
        </svg>
      </div>
    </section>
  )
}

const GraficaDistribucionRoles = ({ datos }) => {
  const radio = 66
  const circunferencia = 2 * Math.PI * radio
  const total = datos.reduce((suma, rol) => suma + rol.count, 0)
  const segmentos = datos.map((rol, indice) => ({
    rol,
    longitudSegmento: total ? (rol.count / total) * circunferencia : 0,
    desplazamiento: -datos
      .slice(0, indice)
      .reduce((suma, rolPrevio) => suma + (total ? (rolPrevio.count / total) * circunferencia : 0), 0),
  }))

  return (
    <section aria-labelledby="titulo-distribucion-roles" className="admin-panel admin-chart-panel">
      <div className="admin-panel-heading">
        <div>
          <span className="admin-eyebrow">SEGMENTACIÓN DE CUENTAS</span>
          <h2 id="titulo-distribucion-roles">Distribución de Roles</h2>
        </div>
        <span className="chart-heading-icon"><i aria-hidden="true" className="fa-solid fa-users" /></span>
      </div>
      <div className="role-chart-layout">
        <svg
          aria-labelledby="etiqueta-grafica-roles descripcion-grafica-roles"
          className="role-chart"
          role="img"
          viewBox="0 0 180 180"
        >
          <title id="etiqueta-grafica-roles">Distribución de usuarios activos por rol</title>
          <desc id="descripcion-grafica-roles">
            {datos.map((rol) => `${rol.label}: ${rol.percentage}%`).join('. ')}
          </desc>
          <circle className="role-chart-track" cx="90" cy="90" r={radio} />
          {segmentos.map(({ rol, longitudSegmento, desplazamiento }, indice) => (
            <circle
              className="role-chart-segment"
              cx="90"
              cy="90"
              key={rol.role}
              r={radio}
              stroke={coloresRol[indice % coloresRol.length]}
              strokeDasharray={`${longitudSegmento} ${circunferencia - longitudSegmento}`}
              strokeDashoffset={desplazamiento}
              transform="rotate(-90 90 90)"
            />
          ))}
          <text className="role-chart-caption" textAnchor="middle" x="90" y="76">Total</text>
          <text className="role-chart-total" textAnchor="middle" x="90" y="102">{total}</text>
        </svg>
        <ul className="role-chart-legend">
          {datos.map((rol, indice) => (
            <li key={rol.role}>
              <span className="role-legend-dot" style={{ backgroundColor: coloresRol[indice % coloresRol.length] }} />
              <span className="role-legend-label">{rol.label}</span>
              <strong className="role-legend-pill">{rol.percentage}%</strong>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

const GraficasAdmin = ({
  actividadSemanal,
  weeklyActivity,
  distribucionRoles,
  roleDistribution,
}) => (
  <div className="admin-chart-grid">
    <GraficaActividadSemanal datos={actividadSemanal ?? weeklyActivity ?? []} />
    <GraficaDistribucionRoles datos={distribucionRoles ?? roleDistribution ?? []} />
  </div>
)

export { GraficasAdmin, GraficasAdmin as AdminCharts }
export default GraficasAdmin
