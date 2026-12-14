const CampoBusqueda = ({
  valor,
  value,
  alCambiar,
  onChange,
  marcador,
  placeholder = 'Buscar…',
  etiqueta,
  label = 'Buscar',
  clase = '',
  className = '',
}) => {
  const textoActual = valor ?? value ?? ''
  const manejarCambio = alCambiar ?? onChange
  const textoEtiqueta = etiqueta ?? label
  const textoMarcador = marcador ?? placeholder
  const clasesExtras = `${clase} ${className}`.trim()

  return (
    <label className={`search-input ${clasesExtras}`.trim()}>
      <i aria-hidden="true" className="fa-solid fa-magnifying-glass" />
      <span className="visually-hidden">{textoEtiqueta}</span>
      <input
        aria-label={textoEtiqueta}
        onChange={(evento) => manejarCambio(evento.target.value)}
        placeholder={textoMarcador}
        type="search"
        value={textoActual}
      />
      {textoActual && (
        <button aria-label="Limpiar búsqueda" onClick={() => manejarCambio('')} type="button">
          <i aria-hidden="true" className="fa-solid fa-xmark" />
        </button>
      )}
    </label>
  )
}

export { CampoBusqueda, CampoBusqueda as SearchInput }
export default CampoBusqueda
