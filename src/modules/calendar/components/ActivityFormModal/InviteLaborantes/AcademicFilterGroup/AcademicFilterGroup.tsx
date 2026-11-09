import styles from "./AcademicFilterGroup.module.css";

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
    <div className={styles["filter__group"]}>
      <div className={styles["filter__header"]}>
        <button
          type="button"
          className={styles["filter__toggle"]}
          aria-expanded={!collapsed}
          onClick={onToggle}
        >
          <span>{title}</span>
          <span className={styles["filter__count"]}>({count})</span>
        </button>
        <label className={styles["filter__all"]}>
          <input type="checkbox" checked={allChecked} onChange={(e) => onToggleAll(e.target.checked)} />
          <span>Todas</span>
        </label>
      </div>
      {!collapsed && (
        <div className={styles["filter__list"]}>
          {loading && <p className={styles.hint}>Cargando {title.toLowerCase()}…</p>}
          {!loading && error && (
            <p className={styles.hint} role="alert">
              {error}
            </p>
          )}
          {!loading && !error && options.length === 0 && (
            <p className={styles.hint}>{emptyMessage}</p>
          )}
          {!loading && !error &&
            options.map((option) => (
              <label key={option.id} className={styles["filter__item"]}>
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
