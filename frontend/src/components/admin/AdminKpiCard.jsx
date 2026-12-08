const AdminKpiCard = ({ title, value, icon, tone, helper }) => (
  <article className={`admin-kpi-card admin-kpi-card--${tone}`}>
    <div className="admin-kpi-top">
      <span>{title}</span>
      <span aria-hidden="true" className="admin-kpi-icon">
        <i className={`fa-solid ${icon}`} />
      </span>
    </div>
    <strong className="admin-kpi-value">{value}</strong>
    {helper && <span className="admin-kpi-helper">{helper}</span>}
  </article>
)

export { AdminKpiCard }
