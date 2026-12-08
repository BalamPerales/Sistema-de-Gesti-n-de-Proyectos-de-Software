const iconClasses = {
  grid: 'fa-table-cells-large',
  users: 'fa-users',
  folder: 'fa-folder',
  clipboard: 'fa-clipboard-list',
  clock: 'fa-clock',
  chart: 'fa-chart-column',
  file: 'fa-file-lines',
  check: 'fa-circle-check',
  receipt: 'fa-receipt',
  logout: 'fa-right-from-bracket',
  menu: 'fa-bars',
  close: 'fa-xmark',
  search: 'fa-magnifying-glass',
  arrow: 'fa-arrow-right',
  spark: 'fa-wand-magic-sparkles',
}

const Icon = ({ name, size = 20, className = '' }) => (
  <i
    aria-hidden="true"
    className={`fa-solid ${iconClasses[name] ?? iconClasses.grid} ${className}`}
    style={{ fontSize: `${size}px` }}
  />
)

export { Icon }
