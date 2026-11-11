import { ChevronUp, ChevronDown } from "lucide-react";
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
      {/* Toda la cabecera es ahora el botón toggle */}
      <button
        type="button"
        className={styles["filter__header"]}
        aria-expanded={!collapsed}
        onClick={onToggle}
      >
        <span className={styles["filter__title-wrapper"]}>
          <span className={styles["filter__title"]}>{title}</span>
          <span className={styles["filter__count"]}>({count})</span>
        </span>
        <span className={styles["filter__chevron"]}>
          {collapsed 
            ? <ChevronDown size={18} />
            : <ChevronUp size={18} />
          }
        </span>
      </button>

      {!collapsed && (
        <div className={styles["filter__list"]}>
          {/* Opción "Todas" integrada en la lista */}
          <label className={styles["filter__item"]}>
            <input 
              type="checkbox" 
              checked={allChecked} 
              onChange={(e) => onToggleAll(e.target.checked)} 
            />
            <span>Todas</span>
          </label>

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
