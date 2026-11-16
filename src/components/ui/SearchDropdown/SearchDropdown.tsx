"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import { Search } from "lucide-react";

import styles from "./SearchDropdown.module.css";
import shared from "@/styles/shared.module.css";

export interface SearchFilterOption<T extends string = string> {
  value: T;
  label: string;
}

export interface SearchDropdownProps<T extends string = string> {
  query: string;
  onQueryChange: (value: string) => void;
  placeholder?: string;
  ariaLabel: string;
  /** Opciones fijas en la cabecera del dropdown (opcional). */
  filters?: readonly SearchFilterOption<T>[];
  activeFilter?: T;
  onFilterChange?: (value: T) => void;
  filtersAriaLabel?: string;
  /** Altura máxima del desplegable en px (por defecto 260). */
  maxDropdownHeight?: number;
  /** Se dispara al presionar Backspace con el campo de búsqueda vacío. */
  onBackspaceEmpty?: () => void;
  /** Ref opcional para devolver el foco al input desde acciones externas. */
  inputRef?: RefObject<HTMLInputElement | null>;
  children: ReactNode;
}

interface DropdownPosition {
  position: "absolute" | "fixed";
  top: number;
  left: number;
  width: number;
  maxHeight: number;
}

export function SearchDropdown<T extends string = string>({
  query,
  onQueryChange,
  placeholder = "Buscar…",
  ariaLabel,
  filters,
  activeFilter,
  onFilterChange,
  filtersAriaLabel = "Filtros de búsqueda",
  maxDropdownHeight = 260,
  onBackspaceEmpty,
  inputRef,
  children,
}: SearchDropdownProps<T>) {
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const [portalContainer, setPortalContainer] = useState<HTMLElement | null>(null);
  const [pos, setPos] = useState<DropdownPosition | null>(null);

  const internalInputRef = useRef<HTMLInputElement>(null);
  const resolvedInputRef = inputRef ?? internalInputRef;

  const searchRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const suppressOpenRef = useRef(false);

  const measure = useCallback(
    (container: HTMLElement | null) => {
      const box = boxRef.current;
      if (!box || !container) {
        setPos(null);
        return;
      }

      const b = box.getBoundingClientRect();
      const availableHeight = Math.max(
        160,
        Math.min(maxDropdownHeight, window.innerHeight - b.bottom - 16),
      );

      if (container instanceof HTMLDialogElement) {
        const d = container.getBoundingClientRect();
        setPos({
          position: "absolute",
          top: b.bottom - d.top + 6,
          left: b.left - d.left,
          width: b.width,
          maxHeight: availableHeight,
        });
      } else {
        setPos({
          position: "fixed",
          top: b.bottom + 6,
          left: b.left,
          width: b.width,
          maxHeight: availableHeight,
        });
      }
    },
    [maxDropdownHeight],
  );

  const openDropdown = useCallback(() => {
    if (suppressOpenRef.current) {
      suppressOpenRef.current = false;
      return;
    }
    const container =
      resolvedInputRef.current?.closest("dialog") ?? document.body;
    setPortalContainer(container);
    measure(container);
    setOpen(true);
  }, [measure, resolvedInputRef]);

  const focusInput = () => resolvedInputRef.current?.focus();

  const closeDropdownFromKey = () => {
    const input = resolvedInputRef.current;
    if (input && document.activeElement !== input) {
      suppressOpenRef.current = true;
      input.focus();
    }
    setOpen(false);
  };

  const handleInputKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      if (!open) return;
      e.preventDefault();
      e.stopPropagation();
      closeDropdownFromKey();
      return;
    }

    if (e.key === "Backspace" && query === "" && onBackspaceEmpty) {
      e.preventDefault();
      onBackspaceEmpty();
    }
  };

  const handleDropdownKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Escape") return;
    e.preventDefault();
    e.stopPropagation();
    closeDropdownFromKey();
  };

  const isInside = useCallback((node: Node | null) => {
    if (!node) return false;
    return (
      searchRef.current?.contains(node) === true ||
      dropdownRef.current?.contains(node) === true
    );
  }, []);

  const handleSearchBlur = (e: FocusEvent<HTMLDivElement>) => {
    const next = e.relatedTarget;
    if (!next || isInside(next)) return;
    if (next === portalContainer) return;
    setOpen(false);
  };

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (e.target instanceof Node && isInside(e.target)) return;
      setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open, isInside]);

  useEffect(() => {
    if (!open || !portalContainer) return;
    const update = () => measure(portalContainer);
    update();
    window.addEventListener("resize", update);
    document.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      document.removeEventListener("scroll", update, true);
    };
  }, [open, portalContainer, measure]);

  return (
    <div ref={searchRef} className={styles.search} onBlur={handleSearchBlur}>
      <div
        ref={boxRef}
        className={styles.box}
        onClick={() => {
          focusInput();
          openDropdown();
        }}
      >
        <Search size={16} className={styles["box__icon"]} aria-hidden="true" />
        <input
          ref={resolvedInputRef}
          type="search"
          className={`${styles["box__input"]} ${shared.input}`}
          placeholder={placeholder}
          aria-label={ariaLabel}
          role="combobox"
          aria-expanded={open}
          aria-controls={open ? panelId : undefined}
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          onFocus={openDropdown}
          onKeyDown={handleInputKeyDown}
        />
      </div>

      {open &&
        portalContainer &&
        pos &&
        createPortal(
          <div
            ref={dropdownRef}
            id={panelId}
            className={styles.dropdown}
            style={{
              position: pos.position,
              top: pos.top,
              left: pos.left,
              width: pos.width,
              maxHeight: pos.maxHeight,
            }}
            onKeyDown={handleDropdownKeyDown}
          >
            {filters && filters.length > 0 && (
              <div
                className={styles["dropdown__filters"]}
                role="group"
                aria-label={filtersAriaLabel}
              >
                {filters.map((option) => {
                  const isActive = activeFilter === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      className={`${styles["dropdown__filterBtn"]} ${
                        isActive ? styles["dropdown__filterBtn--active"] : ""
                      }`}
                      aria-pressed={isActive}
                      onClick={() => onFilterChange?.(option.value)}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            )}

            <div className={styles["dropdown__scroll"]}>{children}</div>
          </div>,
          portalContainer,
        )}
    </div>
  );
}
