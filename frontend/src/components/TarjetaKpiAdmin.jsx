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

const TarjetaKpiAdmin = ({
  titulo,
  title,
  valor,
  value,
  icono,
  icon,
  tono,
  tone = 'bosque',
  detalle,
  helper,
}) => {
  const textoTitulo = titulo ?? title
  const textoValor = valor ?? value
  const claseIcono = icono ?? icon
  const claseTono = mapaTonos[tono ?? tone] ?? 'blue'
  const textoDetalle = detalle ?? helper

  return (
    <article className={`admin-kpi-card admin-kpi-card--${claseTono}`}>
      <div className="admin-kpi-top">
        <span>{textoTitulo}</span>
        <span aria-hidden="true" className="admin-kpi-icon">
          <i className={`fa-solid ${claseIcono}`} />
        </span>
      </div>
      <div className="admin-kpi-bottom-row">
        <div className="admin-kpi-metric-group">
          <strong className="admin-kpi-value">{textoValor}</strong>
          {textoDetalle && <span className="admin-kpi-helper">{textoDetalle}</span>}
        </div>
        {claseTono === 'blue' && (
          <span aria-hidden="true" className="nice-mini-bars">
            <i style={{ height: '38%' }} />
            <i style={{ height: '65%' }} />
            <i style={{ height: '100%' }} />
            <i style={{ height: '52%' }} />
          </span>
        )}
      </div>
    </article>
  )
}

export { TarjetaKpiAdmin, TarjetaKpiAdmin as AdminKpiCard }
export default TarjetaKpiAdmin
