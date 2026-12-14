import Swal from 'sweetalert2'

const obtenerValorExportacion = (fila, columna) => {
  const valorExportable = columna.valorExportacion ?? columna.exportValue
  const accesor = columna.accesor ?? columna.accessor
  const clave = columna.clave ?? columna.key

  const valor = valorExportable
    ? valorExportable(fila)
    : accesor
      ? accesor(fila)
      : fila[clave]

  if (valor === null || valor === undefined) return ''
  if (typeof valor === 'object') return JSON.stringify(valor)
  return String(valor)
}

const escaparCelda = (valor, delimitador) => {
  const texto = String(valor ?? '')
  return /["\r\n]/.test(texto) || texto.includes(delimitador)
    ? `"${texto.replaceAll('"', '""')}"`
    : texto
}

const crearCsv = (filas, columnas, delimitador) => {
  const encabezado = columnas
    .map((columna) => escaparCelda(columna.etiqueta ?? columna.label, delimitador))
    .join(delimitador)
  const cuerpo = filas.map((fila) => columnas
    .map((columna) => escaparCelda(obtenerValorExportacion(fila, columna), delimitador))
    .join(delimitador))

  return [encabezado, ...cuerpo].join('\r\n')
}

const descargarArchivo = (contenido, nombreArchivo, tipoMime) => {
  const archivo = new Blob([contenido], { type: tipoMime })
  const url = URL.createObjectURL(archivo)
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = nombreArchivo
  document.body.append(enlace)
  enlace.click()
  enlace.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const activarModoImpresion = (modo) => {
  const limpiarModo = () => {
    if (document.body.dataset.printMode === modo) delete document.body.dataset.printMode
  }

  document.body.dataset.printMode = modo
  window.addEventListener('afterprint', limpiarModo, { once: true })
  window.print()
  window.setTimeout(limpiarModo, 1500)
}

const BarraExportacion = ({
  columnas,
  columns,
  filas,
  rows,
  nombreArchivo,
  filename = 'actividad-reciente',
}) => {
  const listaColumnas = columnas ?? columns ?? []
  const listaFilas = filas ?? rows ?? []
  const archivoDestino = nombreArchivo ?? filename

  const exportarExcel = async () => {
    try {
      descargarArchivo(
        `\uFEFF${crearCsv(listaFilas, listaColumnas, ';')}`,
        `${archivoDestino}.csv`,
        'text/csv;charset=utf-8',
      )
    } catch (error) {
      await Swal.fire({
        icon: 'error',
        title: 'No se pudo exportar a Excel',
        text: error.message || 'El navegador no permitió descargar el archivo.',
        confirmButtonText: 'Aceptar',
        confirmButtonColor: '#073B27',
      })
    }
  }

  const exportarCsv = async () => {
    try {
      descargarArchivo(
        crearCsv(listaFilas, listaColumnas, ','),
        `${archivoDestino}-utf8.csv`,
        'text/csv;charset=utf-8',
      )
    } catch (error) {
      await Swal.fire({
        icon: 'error',
        title: 'No se pudo exportar el CSV',
        text: error.message || 'El navegador no permitió descargar el archivo.',
        confirmButtonText: 'Aceptar',
        confirmButtonColor: '#073B27',
      })
    }
  }

  const copiarAlPortapapeles = async () => {
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('El portapapeles no está disponible en este navegador.')
      }
      await navigator.clipboard.writeText(crearCsv(listaFilas, listaColumnas, '\t'))
      await Swal.fire({
        icon: 'success',
        title: 'Datos copiados',
        text: `${listaFilas.length} registros filtrados se copiaron al portapapeles.`,
        timer: 1600,
        showConfirmButton: false,
      })
    } catch (error) {
      await Swal.fire({
        icon: 'error',
        title: 'No se pudieron copiar los datos',
        text: error.message || 'El navegador no permitió acceder al portapapeles.',
        confirmButtonText: 'Aceptar',
        confirmButtonColor: '#073B27',
      })
    }
  }

  return (
    <div aria-label="Exportar registros filtrados" className="export-toolbar">
      <button onClick={() => activarModoImpresion('filtered')} type="button">
        <i aria-hidden="true" className="fa-solid fa-file-pdf" />
        PDF
      </button>
      <button onClick={() => activarModoImpresion('page')} type="button">
        <i aria-hidden="true" className="fa-solid fa-print" />
        Imprimir
      </button>
      <button onClick={exportarExcel} type="button">
        <i aria-hidden="true" className="fa-solid fa-file-excel" />
        Excel
      </button>
      <button onClick={copiarAlPortapapeles} type="button">
        <i aria-hidden="true" className="fa-solid fa-copy" />
        Copiar
      </button>
      <button onClick={exportarCsv} type="button">
        <i aria-hidden="true" className="fa-solid fa-file-csv" />
        CSV
      </button>
    </div>
  )
}

export { BarraExportacion, BarraExportacion as ExportToolbar }
export default BarraExportacion
