"use client";

/**
 * TEMPORAL — réplica de InviteLaborantes (dropdown portaled + handlers)
 * para reproducir el bug "clic en un laborante cierra el dropdown y no
 * selecciona". Borrar tras diagnosticar.
 */

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import { MessageSquareText, X } from "lucide-react";
import inv from "@/modules/calendar/components/ActivityFormModal/InviteLaborantes/InviteLaborantes.module.css";
import list from "@/modules/calendar/components/ActivityFormModal/InviteLaborantes/LaboranteList/LaboranteList.module.css";

interface Fake {
  id_staff: number;
  user_name: string;
  user_lastname: string;
  user_email: string;
}

const FAKE: Fake[] = [
  { id_staff: 1, user_name: "Ana", user_lastname: "Pérez", user_email: "ana.perez@ufro.cl" },
  { id_staff: 2, user_name: "Benito", user_lastname: "Soto", user_email: "benito.soto@ufro.cl" },
  { id_staff: 3, user_name: "Carla", user_lastname: "Muñoz", user_email: "carla.munoz@ufro.cl" },
];

export default function InviteTestPage() {
  // Réplica del contorno de .activity-dialog + .ui-dialog--structured.
  return (
    <dialog
      open
      style={{
        position: "fixed",
        inset: "50% auto auto 50%",
        transform: "translate(-50%, -50%)",
        margin: 0,
        width: "460px",
        maxHeight: "calc(100dvh - 32px)",
        padding: 0,
        border: 0,
        borderRadius: "14px",
        background: "var(--color-surface, #fff)",
        overflow: "visible",
        display: "flex",
        flexDirection: "column",
        boxShadow: "0 8px 24px rgba(15,23,42,.12)",
      }}
    >
      <div style={{ position: "relative", display: "flex", flexDirection: "column", flex: "1 1 auto", minHeight: 0 }}>
        <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--color-border, #ddd)" }}>
          Nueva Actividad
        </div>
        <div style={{ flex: "1 1 auto", minHeight: 0, overflowY: "auto", padding: "0 22px 16px" }}>
          <div style={{ height: 260 }}>relleno arriba (para forzar scroll del body)</div>
          <TestBody />
          <div style={{ height: 260 }}>relleno abajo</div>
        </div>
      </div>
    </dialog>
  );
}

function TestBody() {
  const panelId = useId();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [dialogEl, setDialogEl] = useState<HTMLDialogElement | null>(null);
  const [pos, setPos] = useState<{ top: number; left: number; width: number; maxHeight: number } | null>(
    null,
  );
  const [selected, setSelected] = useState<string[]>([]);
  const [data] = useState<Fake[]>(FAKE);

  const inputRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const suppressOpenRef = useRef(false);

  const measure = useCallback((dlg: HTMLDialogElement | null) => {
    const box = boxRef.current;
    if (!box || !dlg) {
      setPos(null);
      return;
    }
    const b = box.getBoundingClientRect();
    const d = dlg.getBoundingClientRect();
    setPos({
      top: b.bottom - d.top + 6,
      left: b.left - d.left,
      width: b.width,
      maxHeight: Math.max(160, Math.min(380, window.innerHeight - b.bottom - 16)),
    });
  }, []);

  const openDropdown = useCallback(() => {
    if (suppressOpenRef.current) {
      suppressOpenRef.current = false;
      return;
    }
    const dlg = inputRef.current?.closest("dialog") ?? null;
    setDialogEl(dlg);
    measure(dlg);
    setOpen(true);
  }, [measure]);

  const focusInput = () => inputRef.current?.focus();

  const closeDropdownFromKey = () => {
    const input = inputRef.current;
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
    if (e.key !== "Backspace" || query !== "" || selected.length === 0) return;
    e.preventDefault();
    setSelected((prev) => prev.slice(0, -1));
  };

  const handleDropdownKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Escape") return;
    e.preventDefault();
    e.stopPropagation();
    closeDropdownFromKey();
  };

  const isInside = useCallback((node: Node | null) => {
    if (!node) return false;
    return searchRef.current?.contains(node) === true || dropdownRef.current?.contains(node) === true;
  }, []);

  const handleSearchBlur = (e: FocusEvent<HTMLDivElement>) => {
    const next = e.relatedTarget;
    if (!next || isInside(next)) return;
    if (next === dialogEl) return;
    setOpen(false);
  };

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      // eslint-disable-next-line no-console
      console.log("[test] pointerdown", (e.target as HTMLElement)?.tagName, "inside=", e.target instanceof Node && isInside(e.target));
      if (e.target instanceof Node && isInside(e.target)) return;
      setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open, isInside]);

  useEffect(() => {
    if (!open || !dialogEl) return;
    const update = () => measure(dialogEl);
    update();
    window.addEventListener("resize", update);
    document.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      document.removeEventListener("scroll", update, true);
    };
  }, [open, dialogEl, measure]);

  const toggle = (email: string, checked: boolean) => {
    // eslint-disable-next-line no-console
    console.log("[test] toggle", email, checked);
    setSelected((prev) => (checked ? [...prev, email] : prev.filter((v) => v !== email)));
    if (checked) focusInput();
  };

  const filtered = data.filter((l) => !selected.includes(l.user_email));

  return (
    <div className={inv["inv__panel"]}>
      <div ref={searchRef} className={inv["inv__search"]} onBlur={handleSearchBlur}>
        <div
          ref={boxRef}
          className={inv["inv__box"]}
          onClick={() => {
            focusInput();
            openDropdown();
          }}
        >
          <input
            ref={inputRef}
            type="search"
            className={inv["inv__input"]}
            placeholder="Buscar laborante…"
            aria-label="Buscar laborante"
            role="combobox"
            aria-expanded={open}
            aria-controls={open ? panelId : undefined}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={openDropdown}
            onKeyDown={handleInputKeyDown}
          />
        </div>

        {open && dialogEl && pos &&
          createPortal(
            <div
              ref={dropdownRef}
              id={panelId}
              className={inv["inv__dropdown"]}
              style={{ top: pos.top, left: pos.left, width: pos.width, maxHeight: pos.maxHeight }}
              onKeyDown={handleDropdownKeyDown}
            >
              <div className={list.list} role="group" aria-label="Laborantes disponibles">
                {filtered.map((laborante) => {
                  const email = laborante.user_email;
                  return (
                    <div key={email} className={list.itemWrapper}>
                      <label className={list.item}>
                        <input
                          type="checkbox"
                          checked={selected.includes(email)}
                          onChange={(e) => toggle(email, e.target.checked)}
                        />
                        <span className={list.avatar} aria-hidden="true">
                          {email.charAt(0).toUpperCase()}
                        </span>
                        <span className={list["item__text"]}>
                          <span className={list["item__name"]}>
                            {laborante.user_name} {laborante.user_lastname}
                          </span>
                          <span className={list["item_meta"]}>
                            <span className={list["item_email"]}>{email}</span>
                          </span>
                        </span>
                      </label>
                      <button type="button" className={list.commentButton} aria-label="Comentario">
                        <MessageSquareText size={14} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>,
            dialogEl,
          )}
      </div>

      <div className={inv["inv__invitados"]}>
        <span className={inv["inv__invitados-title"]}>Invitados</span>
        {selected.length === 0 ? (
          <p className={inv["inv__hint"]}>Ningún laborante invitado aún.</p>
        ) : (
          <ul className={inv["inv__invitados-list"]}>
            {selected.map((email) => (
              <li key={email} className={inv["inv__invitados-item"]}>
                <span className={inv["inv__invitados-avatar"]} aria-hidden="true">
                  {email.charAt(0).toUpperCase()}
                </span>
                <span className={inv["inv__invitados-text"]}>
                  <span className={inv["inv__invitados-name"]}>{email}</span>
                  <span className={inv["inv__invitados-email"]}>{email}</span>
                </span>
                <button
                  type="button"
                  className={inv["inv__invitados-remove"]}
                  aria-label={`Quitar a ${email}`}
                  onClick={() => setSelected((prev) => prev.filter((v) => v !== email))}
                >
                  <X size={14} aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
