import { ChevronUp, ChevronDown } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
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

interface DropdownPos {
  top: number;
  left: number;
  width: number;
  viewportMaxHeight: number;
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
  const groupRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [dialogEl, setDialogEl] = useState<HTMLDialogElement | null>(null);
  const [pos, setPos] = useState<DropdownPos | null>(null);

  const maxItems = 10;
  const visibleItems = Math.min(options.length + 1, maxItems);

  const measure = useCallback(() => {
    const group = groupRef.current;
    if (!group) return;

    const dlg = group.closest("dialog");
    setDialogEl(dlg);

    if (!dlg) {
      setPos(null);
      return;
    }

    const g = group.getBoundingClientRect();
    const d = dlg.getBoundingClientRect();

    setPos({
      top: g.bottom - d.top,
      left: g.left - d.left,
      width: g.width,
      // Evita que la lista se salga por el borde inferior de la ventana
      viewportMaxHeight: Math.max(140, window.innerHeight - g.bottom - 16),
    });
  }, []);

  useLayoutEffect(() => {
    if (collapsed) {
      setPos(null);
      return;
    }

    measure();
    window.addEventListener("resize", measure);
    document.addEventListener("scroll", measure, true);

    return () => {
      window.removeEventListener("resize", measure);
      document.removeEventListener("scroll", measure, true);
    };
  }, [collapsed, measure, options.length, loading, error]);

  useEffect(() => {
    if (collapsed) return;

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (!target) return;

      const clickedHeader = groupRef.current?.contains(target) ?? false;
      const clickedList = listRef.current?.contains(target) ?? false;

      if (!clickedHeader && !clickedList) {
        onToggle();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [collapsed, onToggle]);

  const listContent = (
    <div
      ref={listRef}
      className={styles["filter__list"]}
      style={
        {
          "--visible-items": visibleItems,
          ...(dialogEl && pos
            ? {
                top: pos.top,
                left: pos.left,
                width: pos.width,
                "--viewport-max-height": `${pos.viewportMaxHeight}px`,
              }
            : {}),
        } as React.CSSProperties
      }
    >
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
      {!loading &&
        !error &&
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
  );

  return (
    <div
      ref={groupRef}
      className={`
        ${styles["filter__group"]} 
        ${!collapsed ? styles["filter__group--expanded"] : ""}
      `}
    >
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
          {collapsed ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
        </span>
      </button>

      {!collapsed &&
        (dialogEl
          ? pos && createPortal(listContent, dialogEl)
          : listContent)}
    </div>
  );
}
