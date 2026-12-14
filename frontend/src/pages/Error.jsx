import { useEffect } from 'react'
import { NavLink } from 'react-router-dom'
import Swal from 'sweetalert2'

const Error = () => {
  useEffect(() => {
    Swal.fire({
      icon: 'error',
      title: 'Oops...',
      text: 'Página no encontrada',
      confirmButtonColor: '#073B27',
    })
  }, [])

  return (
    <main className="nice-auth-shell">
      <section className="nice-error-card">
        <span className="nice-error-badge">Error 404</span>
        <h1>Página no encontrada</h1>
        <p>
          La ruta que estás buscando no se encuentra disponible. Verifica la dirección o regresa al panel principal.
        </p>
        <NavLink className="nice-lime-submit text-decoration-none" to="/">
          <i aria-hidden="true" className="fa-solid fa-house" />
          Volver al Inicio
        </NavLink>
      </section>
    </main>
  )
}

export { Error }
export default Error
