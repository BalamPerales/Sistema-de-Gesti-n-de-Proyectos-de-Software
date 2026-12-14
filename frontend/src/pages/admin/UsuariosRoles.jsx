import { useContext, useEffect, useMemo, useState } from 'react'
import Swal from 'sweetalert2'
import { CampoBusqueda } from '../../components/CampoBusqueda.jsx'
import { TablaDatos } from '../../components/TablaDatos.jsx'
import Contexto from '../../context/Contexto.jsx'
import { clienteHttp } from '../../context/servicios/clienteHttp.js'
import { formatearFechaHora } from '../../context/servicios/formateadores.js'
import { aColeccionApi, desempaquetarRespuesta } from '../../context/servicios/respuestaApi.js'
import { etiquetasRol, roles } from '../../context/servicios/roles.js'
import { useFormulario } from '../../context/servicios/useFormulario.js'

const emptyUserForm = {
  name: '',
  email: '',
  role: roles.collaborator,
  status: 'active',
}

const statusLabels = {
  active: 'Activo',
  inactive: 'Inactivo',
}

const UsuariosRoles = () => {
  const { usuario: user } = useContext(Contexto)
  const { values, errors, handleChange, reset, validate } = useFormulario(emptyUserForm, {
    name: { required: true, minLength: 2 },
    email: { required: true, email: true },
    role: { required: true },
  })
  const [users, setUsers] = useState([])
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [editingUser, setEditingUser] = useState(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [savingUserId, setSavingUserId] = useState('')
  const [error, setError] = useState('')

  const auditActor = {
    name: user?.name ?? 'Administrador',
    role: etiquetasRol[user?.role] ?? etiquetasRol[roles.admin],
  }

  useEffect(() => {
    let isMounted = true
    const loadUsers = async () => {
      try {
        const result = await clienteHttp.get('/admin/users')
        if (isMounted) setUsers(aColeccionApi(result))
      } catch (requestError) {
        if (isMounted) setError(requestError.message || 'No se pudieron cargar los usuarios.')
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }

    loadUsers()
    return () => {
      isMounted = false
    }
  }, [])

  const filteredUsers = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase('es-MX')
    return users.filter((account) => {
      const matchesSearch = !normalizedSearch
        || `${account.name} ${account.email} ${etiquetasRol[account.role] ?? account.role}`
          .toLocaleLowerCase('es-MX')
          .includes(normalizedSearch)
      const matchesRole = roleFilter === 'all' || account.role === roleFilter
      const matchesStatus = statusFilter === 'all' || account.status === statusFilter
      return matchesSearch && matchesRole && matchesStatus
    })
  }, [users, search, roleFilter, statusFilter])

  const openCreateModal = () => {
    setEditingUser(null)
    reset({ ...emptyUserForm })
    setIsModalOpen(true)
  }

  const openEditModal = (account) => {
    setEditingUser(account)
    reset({
      name: account.name,
      email: account.email,
      role: account.role,
      status: account.status,
    })
    setIsModalOpen(true)
  }

  const handleSave = async (event) => {
    event.preventDefault()
    if (!validate()) return

    setIsSaving(true)
    setError('')
    const payload = {
      ...values,
      name: values.name.trim(),
      email: values.email.trim().toLowerCase(),
      auditActor,
    }

    try {
      if (editingUser) {
        const savedUser = desempaquetarRespuesta(await clienteHttp.put(`/admin/users/${editingUser.id}`, payload))
        setUsers((currentUsers) => currentUsers.map((account) => (
          account.id === savedUser.id ? savedUser : account
        )))
      } else {
        const savedUser = desempaquetarRespuesta(await clienteHttp.post('/admin/users', payload))
        setUsers((currentUsers) => [savedUser, ...currentUsers])
      }

      setIsModalOpen(false)
      await Swal.fire({
        icon: 'success',
        title: editingUser ? 'Usuario actualizado' : 'Usuario creado',
        text: 'El cambio quedó registrado en la bitácora.',
        timer: 1700,
        showConfirmButton: false,
      })
    } catch (requestError) {
      setError(requestError.message || 'No se pudo guardar el usuario.')
      await Swal.fire({
        icon: 'error',
        title: 'No se pudo guardar',
        text: requestError.message || 'Verifica los datos e intenta de nuevo.',
        confirmButtonText: 'Aceptar',
      })
    } finally {
      setIsSaving(false)
    }
  }

  const handleToggleStatus = async (account) => {
    const nextStatus = account.status === 'active' ? 'inactive' : 'active'
    const result = await Swal.fire({
      icon: 'warning',
      title: nextStatus === 'active' ? '¿Activar usuario?' : '¿Desactivar usuario?',
      text: `${account.name} pasará a estado ${statusLabels[nextStatus].toLowerCase()}.`,
      showCancelButton: true,
      confirmButtonText: nextStatus === 'active' ? 'Activar' : 'Desactivar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: nextStatus === 'active' ? '#073B27' : '#e11d48',
    })
    if (!result.isConfirmed) return

    setSavingUserId(account.id)
    try {
      const updatedUser = desempaquetarRespuesta(await clienteHttp.patch(`/admin/users/${account.id}`, {
        status: nextStatus,
        auditActor,
      }))
      setUsers((currentUsers) => currentUsers.map((item) => (
        item.id === updatedUser.id ? updatedUser : item
      )))
      await Swal.fire({
        icon: 'success',
        title: `Usuario ${statusLabels[nextStatus].toLowerCase()}`,
        text: 'El cambio quedó registrado en la bitácora.',
        timer: 1500,
        showConfirmButton: false,
      })
    } catch (requestError) {
      await Swal.fire({
        icon: 'error',
        title: 'No se pudo actualizar',
        text: requestError.message || 'Intenta de nuevo más tarde.',
        confirmButtonText: 'Aceptar',
      })
    } finally {
      setSavingUserId('')
    }
  }

  const columns = [
    {
      key: 'name',
      label: 'Usuario',
      render: (account) => (
        <div className="admin-user-cell">
          <span className="admin-user-avatar">{account.name.slice(0, 1).toUpperCase()}</span>
          <span>
            <strong>{account.name}</strong>
            <small>{account.email}</small>
          </span>
        </div>
      ),
      exportValue: (account) => account.name,
    },
    { key: 'role', label: 'Rol', accessor: (account) => etiquetasRol[account.role] ?? account.role },
    {
      key: 'status',
      label: 'Estado',
      render: (account) => (
        <span className={`admin-status-badge admin-status-badge--${account.status}`}>
          <i />
          {statusLabels[account.status] ?? account.status}
        </span>
      ),
      exportValue: (account) => statusLabels[account.status] ?? account.status,
    },
    {
      key: 'lastActiveAt',
      label: 'Última actividad',
      className: 'admin-cell-nowrap',
      accessor: (account) => formatearFechaHora(account.lastActiveAt),
    },
    {
      key: 'actions',
      label: 'Acciones',
      className: 'admin-actions-cell',
      render: (account) => (
        <div className="admin-row-actions">
          <button
            aria-label={`Editar ${account.name}`}
            className="admin-icon-button"
            onClick={() => openEditModal(account)}
            title="Editar usuario"
            type="button"
          >
            <i aria-hidden="true" className="fa-solid fa-pen" />
          </button>
          <button
            aria-label={`${account.status === 'active' ? 'Desactivar' : 'Activar'} ${account.name}`}
            className={`admin-icon-button${account.status === 'active' ? ' admin-icon-button--danger' : ''}`}
            disabled={savingUserId === account.id}
            onClick={() => handleToggleStatus(account)}
            title={account.status === 'active' ? 'Desactivar usuario' : 'Activar usuario'}
            type="button"
          >
            <i aria-hidden="true" className={`fa-solid ${account.status === 'active' ? 'fa-user-slash' : 'fa-user-check'}`} />
          </button>
        </div>
      ),
      exportValue: () => '',
    },
  ]

  return (
    <section className="admin-page">
      <header className="admin-page-header">
        <div>
          <span className="admin-eyebrow">ADMINISTRACIÓN DE ACCESOS</span>
          <h1>Usuarios y Roles</h1>
          <p>Administra perfiles, permisos y estado de las cuentas del sistema.</p>
        </div>
        <button className="admin-primary-button" onClick={openCreateModal} type="button">
          <i aria-hidden="true" className="fa-solid fa-user-plus" />
          Nuevo usuario
        </button>
      </header>

      {error && <div className="admin-alert" role="alert">{error}</div>}

      <section className="admin-panel admin-list-panel">
        <div className="admin-list-toolbar">
          <CampoBusqueda
            alCambiar={setSearch}
            etiqueta="Buscar usuarios"
            marcador="Nombre o correo…"
            valor={search}
          />
          <div className="admin-filter-group">
            <label>
              <span>Rol</span>
              <select aria-label="Filtrar usuarios por rol" onChange={(event) => setRoleFilter(event.target.value)} value={roleFilter}>
                <option value="all">Todos los roles</option>
                {Object.values(roles).map((role) => (
                  <option key={role} value={role}>{etiquetasRol[role]}</option>
                ))}
              </select>
            </label>
            <label>
              <span>Estado</span>
              <select aria-label="Filtrar usuarios por estado" onChange={(event) => setStatusFilter(event.target.value)} value={statusFilter}>
                <option value="all">Todos los estados</option>
                <option value="active">Activo</option>
                <option value="inactive">Inactivo</option>
              </select>
            </label>
          </div>
        </div>
        <TablaDatos
          columnas={columns}
          etiquetaAria="Usuarios y roles"
          filas={filteredUsers}
          mensajeVacio={search || roleFilter !== 'all' || statusFilter !== 'all'
            ? 'No hay usuarios que coincidan con los filtros.'
            : 'No hay usuarios registrados.'}
        />
        <div className="admin-table-footer">
          <span>{filteredUsers.length} de {users.length} usuarios</span>
          {isLoading && <span className="admin-loading-label">Cargando usuarios…</span>}
        </div>
      </section>

      {isModalOpen && (
        <div className="admin-modal-backdrop">
          <section aria-labelledby="user-modal-title" aria-modal="true" className="admin-modal" role="dialog">
            <div className="admin-modal-heading">
              <div>
                <span className="admin-eyebrow">{editingUser ? 'EDITAR PERFIL' : 'NUEVA CUENTA'}</span>
                <h2 id="user-modal-title">{editingUser ? 'Editar usuario' : 'Crear usuario'}</h2>
              </div>
              <button aria-label="Cerrar modal" className="admin-icon-button" onClick={() => setIsModalOpen(false)} type="button">
                <i aria-hidden="true" className="fa-solid fa-xmark" />
              </button>
            </div>
            <form className="admin-form" onSubmit={handleSave} noValidate>
              <label className="admin-form-field">
                <span>Nombre completo</span>
                <input
                  aria-invalid={Boolean(errors.name)}
                  className={errors.name ? 'admin-input--error' : ''}
                  name="name"
                  onChange={handleChange}
                  placeholder="Nombre y apellidos"
                  value={values.name}
                />
                {errors.name && <small className="admin-field-error">{errors.name}</small>}
              </label>
              <label className="admin-form-field">
                <span>Correo electrónico</span>
                <input
                  aria-invalid={Boolean(errors.email)}
                  className={errors.email ? 'admin-input--error' : ''}
                  name="email"
                  onChange={handleChange}
                  placeholder="usuario@empresa.com"
                  type="email"
                  value={values.email}
                />
                {errors.email && <small className="admin-field-error">{errors.email}</small>}
              </label>
              <div className="admin-form-grid">
                <label className="admin-form-field">
                  <span>Rol</span>
                  <select name="role" onChange={handleChange} value={values.role}>
                    {Object.values(roles).map((role) => (
                      <option key={role} value={role}>{etiquetasRol[role]}</option>
                    ))}
                  </select>
                </label>
                <label className="admin-form-field">
                  <span>Estado</span>
                  <select name="status" onChange={handleChange} value={values.status}>
                    <option value="active">Activo</option>
                    <option value="inactive">Inactivo</option>
                  </select>
                </label>
              </div>
              <div className="admin-modal-actions">
                <button className="admin-secondary-button" onClick={() => setIsModalOpen(false)} type="button">
                  Cancelar
                </button>
                <button className="admin-primary-button" disabled={isSaving} type="submit">
                  <i aria-hidden="true" className={`fa-solid ${isSaving ? 'fa-spinner fa-spin' : 'fa-floppy-disk'}`} />
                  {isSaving ? 'Guardando…' : 'Guardar usuario'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </section>
  )
}

export { UsuariosRoles }
export default UsuariosRoles
