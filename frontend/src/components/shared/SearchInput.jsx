const SearchInput = ({ value, onChange, placeholder = 'Buscar…', label = 'Buscar', className = '' }) => (
  <label className={`search-input ${className}`.trim()}>
    <i aria-hidden="true" className="fa-solid fa-magnifying-glass" />
    <span className="visually-hidden">{label}</span>
    <input
      aria-label={label}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      type="search"
      value={value}
    />
    {value && (
      <button aria-label="Limpiar búsqueda" onClick={() => onChange('')} type="button">
        <i aria-hidden="true" className="fa-solid fa-xmark" />
      </button>
    )}
  </label>
)

export { SearchInput }
