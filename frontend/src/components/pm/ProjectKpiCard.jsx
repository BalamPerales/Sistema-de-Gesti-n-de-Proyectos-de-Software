const ProjectKpiCard = ({ title, value, helper, icon, tone = 'blue', progress }) => (
  <article className={`pm-kpi-card pm-kpi-card--${tone}`}>
    <div className="pm-kpi-heading">
      <span>{title}</span>
      <span aria-hidden="true" className="pm-kpi-icon">
        <i className={`fa-solid ${icon}`} />
      </span>
    </div>
    <strong className="pm-kpi-value">{value}</strong>
    {helper && <span className="pm-kpi-helper">{helper}</span>}
    {Number.isFinite(progress) && (
      <div
        aria-label={`${title}: ${Math.round(Math.min(100, Math.max(0, progress)))}%`}
        aria-valuemax="100"
        aria-valuemin="0"
        aria-valuenow={Math.round(Math.min(100, Math.max(0, progress)))}
        className="pm-progress-track pm-kpi-progress-track"
        role="progressbar"
      >
        <span style={{ width: `${Math.min(100, Math.max(0, progress))}%` }} />
      </div>
    )}
  </article>
)

export { ProjectKpiCard }
