const obtenerValorCelda = (fila, columna) => {
  const accesor = columna.accesor ?? columna.accessor
  if (accesor) return accesor(fila)
  const clave = columna.clave ?? columna.key
  return fila[clave]
}

const TablaDatos = ({
  columnas,
  columns,
  filas,
  rows,
  mensajeVacio,
  emptyMessage = 'No hay registros para mostrar.',
  obtenerClaveFila,
  getRowKey = (fila) => fila.id,
  clase = '',
  className = '',
  etiquetaAria,
  ariaLabel = 'Tabla de datos',
}) => {
  const listaColumnas = columnas ?? columns ?? []
  const listaFilas = filas ?? rows ?? []
  const textoVacio = mensajeVacio ?? emptyMessage
  const resolverClave = obtenerClaveFila ?? getRowKey
  const clasesExtras = `${clase} ${className}`.trim()
  const descripcionAria = etiquetaAria ?? ariaLabel

  return (
    <div className={`admin-table-wrap ${clasesExtras}`.trim()}>
      <table aria-label={descripcionAria} className="admin-table">
        <thead>
          <tr>
            {listaColumnas.map((columna) => (
              <th key={columna.clave ?? columna.key} scope="col">
                {columna.etiqueta ?? columna.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {listaFilas.map((fila, indiceFila) => (
            <tr key={resolverClave(fila) ?? indiceFila}>
              {listaColumnas.map((columna) => {
                const renderizar = columna.renderizar ?? columna.render
                return (
                  <td
                    className={columna.clase ?? columna.className ?? ''}
                    key={columna.clave ?? columna.key}
                  >
                    {renderizar ? renderizar(fila) : obtenerValorCelda(fila, columna)}
                  </td>
                )
              })}
            </tr>
          ))}
          {!listaFilas.length && (
            <tr>
              <td className="admin-table-empty" colSpan={listaColumnas.length}>{textoVacio}</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

export { TablaDatos, TablaDatos as DataTable }
export default TablaDatos
