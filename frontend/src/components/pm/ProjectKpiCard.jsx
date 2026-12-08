const ProjectKpiCard = ({ title, value, helper, icon, tone = 'blue' }) => (
  <article className={`pm-kpi-card pm-kpi-card--${tone}`}>
    <div className="pm-kpi-heading">
      <span>{title}</span>
      <span aria-hidden="true" className="pm-kpi-icon">
        <i className={`fa-solid ${icon}`} />
      </span>
    </div>
    <strong className="pm-kpi-value">{value}</strong>
    {helper && <span className="pm-kpi-helper">{helper}</span>}
  </article>
)

export { ProjectKpiCard }
