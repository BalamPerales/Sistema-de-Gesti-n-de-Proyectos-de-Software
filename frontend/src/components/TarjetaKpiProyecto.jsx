const mapaTonos = {
  bosque: 'blue',
  lima: 'green',
  ambar: 'amber',
  violeta: 'violet',
  blue: 'blue',
  green: 'green',
  amber: 'amber',
  violet: 'violet',
}

const TarjetaKpiProyecto = ({
  titulo,
  title,
  valor,
  value,
  detalle,
  helper,
  icono,
  icon,
  tono,
  tone = 'bosque',
  progreso,
  progress,
}) => {
  const textoTitulo = titulo ?? title
  const textoValor = valor ?? value
  const textoDetalle = detalle ?? helper
  const claseIcono = icono ?? icon
  const claseTono = mapaTonos[tono ?? tone] ?? 'blue'
  const valorProgreso = progreso ?? progress

  return (
    <article className={`pm-kpi-card pm-kpi-card--${claseTono}`}>
      <div className="pm-kpi-heading">
        <span>{textoTitulo}</span>
        <span aria-hidden="true" className="pm-kpi-icon">
          <i className={`fa-solid ${claseIcono}`} />
        </span>
      </div>
      <div className="pm-kpi-body-row">
        <div className="pm-kpi-metric-group">
          <strong className="pm-kpi-value">{textoValor}</strong>
          {textoDetalle && <span className="pm-kpi-helper">{textoDetalle}</span>}
        </div>
        {claseTono === 'blue' && !Number.isFinite(valorProgreso) && (
          <span aria-hidden="true" className="nice-mini-bars">
            <i style={{ height: '42%' }} />
            <i style={{ height: '72%' }} />
            <i style={{ height: '100%' }} />
            <i style={{ height: '58%' }} />
          </span>
        )}
      </div>
      {Number.isFinite(valorProgreso) && (
        <div
          aria-label={`${textoTitulo}: ${Math.round(Math.min(100, Math.max(0, valorProgreso)))}%`}
          aria-valuemax="100"
          aria-valuemin="0"
          aria-valuenow={Math.round(Math.min(100, Math.max(0, valorProgreso)))}
          className="pm-progress-track pm-kpi-progress-track"
          role="progressbar"
        >
          <span style={{ width: `${Math.min(100, Math.max(0, valorProgreso))}%` }} />
        </div>
      )}
    </article>
  )
}

export { TarjetaKpiProyecto, TarjetaKpiProyecto as ProjectKpiCard }
export default TarjetaKpiProyecto
