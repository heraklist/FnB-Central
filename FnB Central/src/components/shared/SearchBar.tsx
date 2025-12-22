interface FilterOption {
  value: string;
  label: string;
}

interface SearchBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  placeholder?: string;
  filterValue?: string;
  onFilterChange?: (value: string) => void;
  filterOptions?: FilterOption[];
  filterPlaceholder?: string;
  resultsCount?: { filtered: number; total: number };
}

/**
 * Reusable SearchBar component with optional filtering
 * Provides search input with clear button and optional filter dropdown
 */
export default function SearchBar({
  searchQuery,
  onSearchChange,
  placeholder = 'Αναζήτηση...',
  filterValue,
  onFilterChange,
  filterOptions,
  filterPlaceholder = 'Φίλτρο',
  resultsCount,
}: SearchBarProps) {
  return (
    <div className="search-bar" style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginBottom: '1rem' }}>
      {/* Search input */}
      <div className="search-input-wrapper" style={{ flex: 1, position: 'relative', display: 'flex', alignItems: 'center' }}>
        <span className="search-icon" style={{ position: 'absolute', left: '0.75rem', color: '#999' }}>🔍</span>
        <input
          type="text"
          placeholder={placeholder}
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="search-input"
          style={{
            width: '100%',
            paddingLeft: '2.5rem',
            paddingRight: searchQuery ? '2.5rem' : '0.75rem',
            padding: searchQuery ? '0.5rem 2.5rem 0.5rem 2.5rem' : '0.5rem 0.75rem 0.5rem 2.5rem',
          }}
        />
        {searchQuery && (
          <button
            onClick={() => onSearchChange('')}
            className="clear-search"
            style={{
              position: 'absolute',
              right: '0.75rem',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              fontSize: '1.2rem',
              color: '#999',
              padding: '0.25rem',
            }}
            title="Διαγραφή"
          >
            ✕
          </button>
        )}
      </div>

      {/* Filter select */}
      {filterOptions && onFilterChange && (
        <select
          value={filterValue || ''}
          onChange={(e) => onFilterChange(e.target.value)}
          className="filter-select"
          style={{ padding: '0.5rem', borderRadius: '4px', border: '1px solid #ddd' }}
        >
          <option value="">{filterPlaceholder}</option>
          {filterOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}

      {/* Results count */}
      {resultsCount && (
        <div className="results-count" style={{ fontSize: '0.9rem', color: '#666', whiteSpace: 'nowrap' }}>
          {resultsCount.filtered} / {resultsCount.total}
        </div>
      )}
    </div>
  );
}
