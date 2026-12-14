const clasesIcono = {
  cuadricula: 'fa-table-cells-large',
  usuarios: 'fa-users',
  carpeta: 'fa-folder',
  portapapeles: 'fa-clipboard-list',
  reloj: 'fa-clock',
  grafica: 'fa-chart-column',
  archivo: 'fa-file-lines',
  verificacion: 'fa-circle-check',
  recibo: 'fa-receipt',
  salir: 'fa-right-from-bracket',
  menu: 'fa-bars',
  cerrar: 'fa-xmark',
  buscar: 'fa-magnifying-glass',
  flecha: 'fa-arrow-right',
  destello: 'fa-wand-magic-sparkles',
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
  close: 'fa-xmark',
  search: 'fa-magnifying-glass',
  arrow: 'fa-arrow-right',
  spark: 'fa-wand-magic-sparkles',
}

const Icono = ({ nombre, name, tamano, size = 20, clase = '', className = '' }) => {
  const clave = nombre ?? name ?? 'cuadricula'
  const dimension = tamano ?? size
  const clasesExtras = `${clase} ${className}`.trim()

  return (
    <i
      aria-hidden="true"
      className={`fa-solid ${clasesIcono[clave] ?? clasesIcono.cuadricula} ${clasesExtras}`.trim()}
      style={{ fontSize: `${dimension}px` }}
    />
  )
}

export { Icono, Icono as Icon }
export default Icono
