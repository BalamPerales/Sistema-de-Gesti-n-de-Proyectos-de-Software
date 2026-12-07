import { Icon } from '../../components/shared/Icon.jsx'

const ModulePlaceholder = ({ title, description = 'Esta vista se habilitará en el siguiente bloque de desarrollo.' }) => (
  <section className="module-placeholder">
    <div className="module-placeholder-icon"><Icon name="spark" size={22} /></div>
    <div className="eyebrow"><span /> ESPACIO DE TRABAJO</div>
    <h1>{title}</h1>
    <p>{description}</p>
    <div className="placeholder-status"><span /> Módulo preparado para su implementación</div>
  </section>
)

export { ModulePlaceholder }
