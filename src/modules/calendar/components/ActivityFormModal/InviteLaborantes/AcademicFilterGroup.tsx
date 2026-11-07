import styles from "./InviteLaborantes.module.css";

export interface AcademicFilterGroupProps {
  title: string;
  count: number;
  collapsed: boolean;
  onToggle: () => void;
  allChecked: boolean;
  onToggleAll: (checked: boolean) => void;
  loading: boolean;
  error: string | null;
  options: Array<{ id: number; label: string }>;
  selectedIds: number[];
  onToggleOption: (id: number, checked: boolean) => void;
  emptyMessage: string;
}

export function AcademicFilterGroup({
  title,
  count,
  collapsed,
  onToggle,
  allChecked,
  onToggleAll,
  loading,
  error,
  options,
  selectedIds,
  onToggleOption,
  emptyMessage,
}: AcademicFilterGroupProps) {
  return (
    <div className={styles.inv__filterGroup}>
      <div className={styles.inv__filterHeader}>
        <button
          type="button"
          className={styles.inv__filterToggle}
          aria-expanded={!collapsed}
          onClick={onToggle}
        >
          <span>{title}</span>
          <span className={styles.inv__filterCount}>({count})</span>
        </button>
        <label className={styles.inv__filterAll}>
          <input type="checkbox" checked={allChecked} onChange={(e) => onToggleAll(e.target.checked)} />
          <span>Todas</span>
        </label>
      </div>
      {!collapsed && (
        <div className={styles.inv__filterList}>
          {loading && <p className={styles.inv__hint}>Cargando {title.toLowerCase()}…</p>}
          {!loading && error && (
            <p className={styles.inv__hint} role="alert">
              {error}
            </p>
          )}
          {!loading && !error && options.length === 0 && (
            <p className={styles.inv__hint}>{emptyMessage}</p>
          )}
          {!loading && !error &&
            options.map((option) => (
              <label key={option.id} className={styles.inv__filterItem}>
                <input
                  type="checkbox"
                  checked={allChecked || selectedIds.includes(option.id)}
                  onChange={(e) => onToggleOption(option.id, e.target.checked)}
                />
                <span>{option.label}</span>
              </label>
            ))}
        </div>
      )}
    </div>
  );
}
