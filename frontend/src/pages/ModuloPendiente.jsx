import { Icono } from '../components/Icono.jsx'

const ModuloPendiente = ({
  titulo,
  descripcion = 'Esta vista se habilitará en el siguiente bloque de desarrollo.',
}) => (
  <section className="module-placeholder">
    <div className="module-placeholder-icon"><Icono nombre="destello" tamano={22} /></div>
    <div className="admin-eyebrow">ESPACIO DE TRABAJO</div>
    <h1>{titulo}</h1>
    <p>{descripcion}</p>
    <div className="placeholder-status"><span /> Módulo preparado para su implementación</div>
  </section>
)

export { ModuloPendiente }
export default ModuloPendiente
