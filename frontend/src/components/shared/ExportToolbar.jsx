import Swal from 'sweetalert2'

const getExportValue = (row, column) => {
  const value = column.exportValue
    ? column.exportValue(row)
    : column.accessor
      ? column.accessor(row)
      : row[column.key]

  if (value === null || value === undefined) return ''
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

const escapeCell = (value, delimiter) => {
  const text = String(value ?? '')
  return /["\r\n]/.test(text) || text.includes(delimiter)
    ? `"${text.replaceAll('"', '""')}"`
    : text
}

const createCsv = (rows, columns, delimiter) => {
  const header = columns.map((column) => escapeCell(column.label, delimiter)).join(delimiter)
  const body = rows.map((row) => columns
    .map((column) => escapeCell(getExportValue(row, column), delimiter))
    .join(delimiter))

  return [header, ...body].join('\r\n')
}

const downloadFile = (content, filename, mimeType) => {
  const file = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const setPrintMode = (mode) => {
  const clearMode = () => {
    if (document.body.dataset.printMode === mode) delete document.body.dataset.printMode
  }

  document.body.dataset.printMode = mode
  window.addEventListener('afterprint', clearMode, { once: true })
  window.print()
  window.setTimeout(clearMode, 1500)
}

const ExportToolbar = ({ columns, rows, filename = 'actividad-reciente' }) => {
  const handleExcel = async () => {
    try {
      downloadFile(`\uFEFF${createCsv(rows, columns, ';')}`, `${filename}.csv`, 'text/csv;charset=utf-8')
    } catch (error) {
      await Swal.fire({
        icon: 'error',
        title: 'No se pudo exportar a Excel',
        text: error.message || 'El navegador no permitió descargar el archivo.',
        confirmButtonText: 'Aceptar',
      })
    }
  }

  const handleCsv = async () => {
    try {
      downloadFile(createCsv(rows, columns, ','), `${filename}-utf8.csv`, 'text/csv;charset=utf-8')
    } catch (error) {
      await Swal.fire({
        icon: 'error',
        title: 'No se pudo exportar el CSV',
        text: error.message || 'El navegador no permitió descargar el archivo.',
        confirmButtonText: 'Aceptar',
      })
    }
  }

  const handleCopy = async () => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('El portapapeles no está disponible en este navegador.')
      await navigator.clipboard.writeText(createCsv(rows, columns, '\t'))
      await Swal.fire({
        icon: 'success',
        title: 'Datos copiados',
        text: `${rows.length} registros filtrados se copiaron al portapapeles.`,
        timer: 1600,
        showConfirmButton: false,
      })
    } catch (error) {
      await Swal.fire({
        icon: 'error',
        title: 'No se pudieron copiar los datos',
        text: error.message || 'El navegador no permitió acceder al portapapeles.',
        confirmButtonText: 'Aceptar',
      })
    }
  }

  return (
    <div aria-label="Exportar registros filtrados" className="export-toolbar">
      <button onClick={() => setPrintMode('filtered')} type="button">
        <i aria-hidden="true" className="fa-solid fa-file-pdf" />
        PDF
      </button>
      <button onClick={() => setPrintMode('page')} type="button">
        <i aria-hidden="true" className="fa-solid fa-print" />
        Imprimir
      </button>
      <button onClick={handleExcel} type="button">
        <i aria-hidden="true" className="fa-solid fa-file-excel" />
        Excel
      </button>
      <button onClick={handleCopy} type="button">
        <i aria-hidden="true" className="fa-solid fa-copy" />
        Copiar
      </button>
      <button onClick={handleCsv} type="button">
        <i aria-hidden="true" className="fa-solid fa-file-csv" />
        CSV
      </button>
    </div>
  )
}

export { ExportToolbar }
