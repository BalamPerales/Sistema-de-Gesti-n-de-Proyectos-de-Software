const getCellValue = (row, column) => {
  if (column.accessor) return column.accessor(row)
  return row[column.key]
}

const DataTable = ({
  columns,
  rows,
  emptyMessage = 'No hay registros para mostrar.',
  getRowKey = (row) => row.id,
  className = '',
  ariaLabel = 'Tabla de datos',
}) => (
  <div className={`admin-table-wrap ${className}`.trim()}>
    <table aria-label={ariaLabel} className="admin-table">
      <thead>
        <tr>
          {columns.map((column) => (
            <th key={column.key} scope="col">{column.label}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, rowIndex) => (
          <tr key={getRowKey(row) ?? rowIndex}>
            {columns.map((column) => (
              <td className={column.className ?? ''} key={column.key}>
                {column.render ? column.render(row) : getCellValue(row, column)}
              </td>
            ))}
          </tr>
        ))}
        {!rows.length && (
          <tr>
            <td className="admin-table-empty" colSpan={columns.length}>{emptyMessage}</td>
          </tr>
        )}
      </tbody>
    </table>
  </div>
)

export { DataTable }
