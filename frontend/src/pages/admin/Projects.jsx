import { useEffect, useMemo, useState } from 'react'
import { httpClient } from '../../api/httpClient.jsx'
import { DataTable } from '../../components/shared/DataTable.jsx'
import { SearchInput } from '../../components/shared/SearchInput.jsx'
import { useCurrency } from '../../hooks/useCurrency.jsx'
import { toApiCollection } from '../../utils/apiResponse.jsx'
import { formatDate } from '../../utils/formatters.jsx'

const Projects = () => {
  const { formatCurrency } = useCurrency()
  const [projects, setProjects] = useState([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [managerFilter, setManagerFilter] = useState('all')
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true
    const loadProjects = async () => {
      try {
        const result = await httpClient.get('/admin/projects')
        if (isMounted) setProjects(toApiCollection(result))
      } catch (requestError) {
        if (isMounted) setError(requestError.message || 'No se pudieron cargar los proyectos.')
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }

    loadProjects()
    return () => {
      isMounted = false
    }
  }, [])

  const statuses = useMemo(() => [...new Set(projects.map((project) => project.status))], [projects])
  const managers = useMemo(() => [...new Set(projects.map((project) => project.manager))], [projects])

  const filteredProjects = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase('es-MX')
    return projects.filter((project) => {
      const matchesSearch = !normalizedSearch
        || `${project.name} ${project.manager}`.toLocaleLowerCase('es-MX').includes(normalizedSearch)
      const matchesStatus = statusFilter === 'all' || project.status === statusFilter
      const matchesManager = managerFilter === 'all' || project.manager === managerFilter
      return matchesSearch && matchesStatus && matchesManager
    })
  }, [projects, search, statusFilter, managerFilter])

  const columns = [
    {
      key: 'name',
      label: 'Proyecto',
      render: (project) => (
        <div className="admin-project-cell">
          <span className="admin-project-icon"><i aria-hidden="true" className="fa-solid fa-diagram-project" /></span>
          <span>
            <strong>{project.name}</strong>
            <small>{project.id}</small>
          </span>
        </div>
      ),
      exportValue: (project) => project.name,
    },
    { key: 'manager', label: 'PM Responsable', accessor: (project) => project.manager },
    {
      key: 'status',
      label: 'Estado',
      render: (project) => <span className={`admin-project-status admin-project-status--${project.status.toLowerCase().replaceAll(' ', '-')}`}>{project.status}</span>,
      exportValue: (project) => project.status,
    },
    {
      key: 'progress',
      label: 'Progreso',
      render: (project) => (
        <div aria-label={`Progreso ${project.progress}%`} className="admin-progress-cell">
          <div className="admin-progress-track">
            <span style={{ width: `${Math.min(100, Math.max(0, Number(project.progress) || 0))}%` }} />
          </div>
          <strong>{project.progress}%</strong>
        </div>
      ),
      exportValue: (project) => `${project.progress}%`,
    },
    {
      key: 'budget',
      label: 'Presupuesto',
      className: 'admin-cell-nowrap',
      accessor: (project) => formatCurrency(project.budget, 'MXN'),
    },
    {
      key: 'updatedAt',
      label: 'Actualizado',
      className: 'admin-cell-nowrap',
      accessor: (project) => formatDate(project.updatedAt),
    },
  ]

  return (
    <section className="admin-page">
      <header className="admin-page-header">
        <div>
          <span className="admin-eyebrow">PORTAFOLIO GLOBAL</span>
          <h1>Proyectos</h1>
          <p>Consulta el estado, responsables, avance y presupuesto de cada proyecto.</p>
        </div>
        <span className="admin-count-chip">
          <i aria-hidden="true" className="fa-solid fa-folder-open" />
          {projects.length} proyectos
        </span>
      </header>

      {error && <div className="admin-alert" role="alert">{error}</div>}

      <section className="admin-panel admin-list-panel">
        <div className="admin-list-toolbar">
          <SearchInput
            label="Buscar proyectos"
            onChange={setSearch}
            placeholder="Proyecto o PM responsable…"
            value={search}
          />
          <div className="admin-filter-group">
            <label>
              <span>Estado</span>
              <select aria-label="Filtrar proyectos por estado" onChange={(event) => setStatusFilter(event.target.value)} value={statusFilter}>
                <option value="all">Todos los estados</option>
                {statuses.map((status) => <option key={status} value={status}>{status}</option>)}
              </select>
            </label>
            <label>
              <span>PM Responsable</span>
              <select aria-label="Filtrar proyectos por responsable" onChange={(event) => setManagerFilter(event.target.value)} value={managerFilter}>
                <option value="all">Todos los PM</option>
                {managers.map((manager) => <option key={manager} value={manager}>{manager}</option>)}
              </select>
            </label>
          </div>
        </div>
        <DataTable
          ariaLabel="Proyectos globales"
          columns={columns}
          emptyMessage={search || statusFilter !== 'all' || managerFilter !== 'all'
            ? 'No hay proyectos que coincidan con los filtros.'
            : 'No hay proyectos registrados.'}
          rows={filteredProjects}
        />
        <div className="admin-table-footer">
          <span>{filteredProjects.length} de {projects.length} proyectos</span>
          {isLoading && <span className="admin-loading-label">Cargando proyectos…</span>}
        </div>
      </section>
    </section>
  )
}

export { Projects }
