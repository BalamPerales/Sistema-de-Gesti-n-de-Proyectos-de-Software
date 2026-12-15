import { useEffect, useMemo, useState } from 'react'
import Swal from 'sweetalert2'
import { httpClient } from '../../api/httpClient.jsx'
import { DataTable } from '../../components/shared/DataTable.jsx'
import { SearchInput } from '../../components/shared/SearchInput.jsx'
import { useAuth } from '../../hooks/useAuth.jsx'
import { useForm } from '../../hooks/useForm.jsx'
import { roleLabels, roles } from '../../constants/roles.jsx'
import { toApiCollection, unwrapApiResponse } from '../../utils/apiResponse.jsx'
import { formatDateTime } from '../../utils/formatters.jsx'

const emptyUserForm = {
  name: '',
  email: '',
  password: '',
  role: roles.collaborator,
  status: 'active',
}

const statusLabels = {
  active: 'Activo',
  inactive: 'Inactivo',
  suspended: 'Suspendido',
}

const defaultRoleToBackendId = {
  [roles.admin]: 1,
  [roles.projectManager]: 2,
  [roles.collaborator]: 3,
  [roles.client]: 4,
}

const backendRoleToFrontend = (rawUser) => {
  const clave = String(rawUser.rol?.clave ?? rawUser.role ?? '').toLowerCase()
  const rolId = Number(rawUser.rol_id ?? rawUser.rol?.id ?? 0)
  if (clave.includes('admin') || rolId === 1) return roles.admin
  if (clave.includes('pm') || clave.includes('manager') || rolId === 2) return roles.projectManager
  if (clave.includes('colab') || clave.includes('collab') || rolId === 3) return roles.collaborator
  if (clave.includes('client') || rolId === 4) return roles.client
  return roles.collaborator
}

const normalizeUser = (rawUser) => {
  const rawStatus = String(rawUser.estado ?? rawUser.status ?? 'activo').toLowerCase()
  const status = rawStatus === 'suspendido' || rawStatus === 'suspended'
    ? 'suspended'
    : rawStatus === 'inactivo' || rawStatus === 'inactive'
      ? 'inactive'
      : 'active'

  return {
    ...rawUser,
    id: rawUser.id,
    name: rawUser.nombre ?? rawUser.name ?? 'Usuario',
    email: rawUser.email ?? '',
    role: backendRoleToFrontend(rawUser),
    status,
    lastActiveAt: rawUser.ultimo_acceso_en ?? rawUser.lastActiveAt ?? rawUser.updated_at ?? null,
  }
}

const extractUsersList = (apiPayload) => {
  const unwrapped = unwrapApiResponse(apiPayload)
  if (Array.isArray(unwrapped?.usuarios?.data)) return unwrapped.usuarios.data
  if (Array.isArray(unwrapped?.usuarios)) return unwrapped.usuarios
  return toApiCollection(unwrapped)
}

const buildRoleIdLookup = (backendRoles = []) => {
  const lookup = { ...defaultRoleToBackendId }
  backendRoles.forEach((r) => {
    const clave = String(r.clave ?? '').toLowerCase()
    if (clave.includes('admin')) lookup[roles.admin] = Number(r.id)
    if (clave.includes('pm') || clave.includes('manager')) lookup[roles.projectManager] = Number(r.id)
    if (clave.includes('colab') || clave.includes('collab')) lookup[roles.collaborator] = Number(r.id)
    if (clave.includes('client')) lookup[roles.client] = Number(r.id)
  })
  return lookup
}

const UsersRoles = () => {
  const { user } = useAuth()
  const { values, errors, handleChange, reset, validate } = useForm(emptyUserForm, {
    name: { required: true, minLength: 2 },
    email: { required: true, email: true },
    role: { required: true },
  })
  const [users, setUsers] = useState([])
  const [roleIdLookup, setRoleIdLookup] = useState(defaultRoleToBackendId)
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
    role: roleLabels[user?.role] ?? roleLabels[roles.admin],
  }

  useEffect(() => {
    let isMounted = true
    const loadUsers = async () => {
      try {
        const result = await httpClient.get('/admin/usuarios?per_page=100')
        const unwrapped = unwrapApiResponse(result)
        const rawList = extractUsersList(unwrapped)
        const backendRoles = Array.isArray(unwrapped?.roles) ? unwrapped.roles : []
        if (isMounted) {
          setUsers(rawList.map(normalizeUser))
          if (backendRoles.length > 0) {
            setRoleIdLookup(buildRoleIdLookup(backendRoles))
          }
        }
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
        || `${account.name} ${account.email} ${roleLabels[account.role] ?? account.role}`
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
      password: '',
      role: account.role,
      status: account.status,
    })
    setIsModalOpen(true)
  }

  const handleSave = async (event) => {
    event.preventDefault()
    if (!validate()) return

    const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/

    if (!editingUser && (!values.password || !passwordPattern.test(values.password.trim()))) {
      await Swal.fire({
        icon: 'warning',
        title: 'Contraseña no válida',
        text: 'La contraseña debe tener al menos 8 caracteres, una mayúscula, una minúscula y un número.',
        confirmButtonText: 'Entendido',
      })
      return
    }

    if (editingUser && values.password?.trim() && !passwordPattern.test(values.password.trim())) {
      await Swal.fire({
        icon: 'warning',
        title: 'Contraseña no válida',
        text: 'La nueva contraseña debe tener al menos 8 caracteres, una mayúscula, una minúscula y un número.',
        confirmButtonText: 'Entendido',
      })
      return
    }

    setIsSaving(true)
    setError('')
    const backendEstado = values.status === 'suspended'
      ? 'suspendido'
      : values.status === 'inactive'
        ? 'inactivo'
        : 'activo'
    const resolvedRoleId = roleIdLookup[values.role] ?? defaultRoleToBackendId[values.role]
    if (!resolvedRoleId) {
      setIsSaving(false)
      setError('Selecciona un rol válido para el usuario.')
      return
    }
    const payload = {
      nombre: values.name.trim(),
      email: values.email.trim().toLowerCase(),
      rol_id: resolvedRoleId,
      estado: backendEstado,
      ...(values.password?.trim() ? { password: values.password.trim() } : {}),
      motivo: editingUser
        ? `Actualización de cuenta realizada por ${auditActor.name}`
        : `Alta de cuenta realizada por ${auditActor.name}`,
    }

    try {
      if (editingUser) {
        const res = unwrapApiResponse(await httpClient.put(`/admin/usuarios/${editingUser.id}`, payload))
        const rawSaved = res?.usuario ?? res?.data ?? res
        const normalizedSaved = normalizeUser({ ...editingUser, ...payload, ...rawSaved })
        setUsers((currentUsers) => currentUsers.map((account) => (
          account.id === normalizedSaved.id ? normalizedSaved : account
        )))
      } else {
        const res = unwrapApiResponse(await httpClient.post('/admin/usuarios', payload))
        const rawSaved = res?.usuario ?? res?.data ?? res
        const normalizedSaved = normalizeUser({ ...payload, ...rawSaved })
        setUsers((currentUsers) => [normalizedSaved, ...currentUsers])
      }

      setIsModalOpen(false)
      await Swal.fire({
        icon: 'success',
        title: editingUser ? 'Usuario actualizado' : 'Usuario creado',
        text: 'El cambio quedó guardado en la base de datos.',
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
    const nextEstadoBackend = nextStatus === 'active' ? 'activo' : 'inactivo'
    const result = await Swal.fire({
      icon: 'warning',
      title: nextStatus === 'active' ? '¿Activar usuario?' : '¿Desactivar usuario?',
      text: `${account.name} pasará a estado ${statusLabels[nextStatus].toLowerCase()}.`,
      showCancelButton: true,
      confirmButtonText: nextStatus === 'active' ? 'Activar' : 'Desactivar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: nextStatus === 'active' ? '#2563eb' : '#e11d48',
    })
    if (!result.isConfirmed) return

    setSavingUserId(account.id)
    try {
      const res = unwrapApiResponse(await httpClient.patch(`/admin/usuarios/${account.id}/estado`, {
        estado: nextEstadoBackend,
        motivo: `Cambio de estado a ${nextEstadoBackend} por ${auditActor.name}`,
      }))
      const rawUpdated = res?.usuario ?? res?.data ?? res
      const normalizedUpdated = normalizeUser({ ...account, estado: nextEstadoBackend, ...rawUpdated })
      setUsers((currentUsers) => currentUsers.map((item) => (
        item.id === normalizedUpdated.id ? normalizedUpdated : item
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
    { key: 'role', label: 'Rol', accessor: (account) => roleLabels[account.role] ?? account.role },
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
      accessor: (account) => formatDateTime(account.lastActiveAt),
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
          <SearchInput
            label="Buscar usuarios"
            onChange={setSearch}
            placeholder="Nombre o correo…"
            value={search}
          />
          <div className="admin-filter-group">
            <label>
              <span>Rol</span>
              <select aria-label="Filtrar usuarios por rol" onChange={(event) => setRoleFilter(event.target.value)} value={roleFilter}>
                <option value="all">Todos los roles</option>
                {Object.values(roles).map((role) => (
                  <option key={role} value={role}>{roleLabels[role]}</option>
                ))}
              </select>
            </label>
            <label>
              <span>Estado</span>
              <select aria-label="Filtrar usuarios por estado" onChange={(event) => setStatusFilter(event.target.value)} value={statusFilter}>
                <option value="all">Todos los estados</option>
                <option value="active">Activo</option>
                <option value="inactive">Inactivo</option>
                <option value="suspended">Suspendido</option>
              </select>
            </label>
          </div>
        </div>
        <DataTable
          ariaLabel="Usuarios y roles"
          columns={columns}
          emptyMessage={search || roleFilter !== 'all' || statusFilter !== 'all'
            ? 'No hay usuarios que coincidan con los filtros.'
            : 'No hay usuarios registrados.'}
          rows={filteredUsers}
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
              <label className="admin-form-field">
                <span>{editingUser ? 'Nueva contraseña (opcional)' : 'Contraseña'}</span>
                <input
                  name="password"
                  onChange={handleChange}
                  placeholder={editingUser ? 'Dejar vacío para conservar actual' : 'Mín. 8 caracteres, mayúscula, minúscula y número'}
                  type="password"
                  value={values.password}
                />
              </label>
              <div className="admin-form-grid">
                <label className="admin-form-field">
                  <span>Rol</span>
                  <select name="role" onChange={handleChange} value={values.role}>
                    {Object.values(roles).map((role) => (
                      <option key={role} value={role}>{roleLabels[role]}</option>
                    ))}
                  </select>
                </label>
                <label className="admin-form-field">
                  <span>Estado</span>
                  <select name="status" onChange={handleChange} value={values.status}>
                    <option value="active">Activo</option>
                    <option value="inactive">Inactivo</option>
                    <option value="suspended">Suspendido</option>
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

export { UsersRoles }