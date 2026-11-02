import { useId, type ReactNode } from "react";
import { colorVars } from "@/modules/calendar/lib/colors";
import Modal from "@/components/ui/Modal/Modal";
import { ChevronLeft, Clock } from "lucide-react";
import styles from "./CalendarDetailsModal.module.css";

/** One row of the day-list mode. `payload` is whatever the caller needs to
 *  reopen the item (the full event/activity). */
export interface DetailItem<T> {
  id: string | number;
  title: string;
  color: string;
  /** Small right-aligned text, e.g. a time or a date range. */
  extra?: string;
  payload: T;
}

export interface CalendarDetailsModalProps<T = unknown> {
  open: boolean;
  onClose: () => void;
  /** "event" or "activity": used for the count line and the back button. */
  noun: string;
  /** Changes re-focus the dialog (and re-announce its title) when the
   *  content swaps, e.g. event details -> that day's list. */
  focusKey?: string;
  /** Sets --activity-color. */
  accent?: string;

  /** Detail mode: title + meta lines + description. */
  heading?: string;
  /**
   * Detail mode: texto del tag al lado del título (p. ej. la hora del
   * evento), con estilo de pill como los tags de `ActivityCard`.
   */
  headingTag?: string;
  meta?: string[];
  description?: string | null;
  onBack?: () => void;
  /**
   * Detail mode: zona opcional de acciones bajo la descripción (p. ej. el
   * estado/botón de convocatoria del coordinador). Opcional: los usos
   * existentes (Calendar/MiniCalendar) no la pasan y no cambian.
   */
  actions?: ReactNode;

  /**
   * Detail mode: navega a la página completa de la actividad
   * (`/actividades/[id]`). Si se pasa, se muestra un botón «Ver detalle»
   * bajo la descripción.
   */
  onOpenDetails?: () => void;

  /** Day-list mode: everything scheduled on one day. */
  items?: DetailItem<T>[];
  onOpenItem?: (item: DetailItem<T>) => void;
}

/**
 * "Everything on a day" list and single-item detail, shared by Calendar and
 * MiniCalendar. Renders list mode when `items` is given, detail mode otherwise.
 */
export default function CalendarDetailsModal<T = unknown>({
  open,
  onClose,
  noun,
  focusKey,
  accent,
  heading,
  headingTag,
  meta,
  description,
  onBack,
  actions,
  items,
  onOpenItem,
  onOpenDetails,
}: CalendarDetailsModalProps<T>) {
  const titleId = useId();

  return (
    <Modal
      open={open}
      onClose={onClose}
      labelledBy={titleId}
      focusKey={focusKey}
      accent={accent}
      dialogClassName={styles["cal-dialog"]}
      innerClassName={styles["cal-dialog__inner"]}
      closeButtonClassName={styles["cal-dialog__close"]}
    >
      {items ? (
        <>
          <h3 id={titleId} className={styles["cal-dialog__title"]}>
            {heading}
          </h3>
          <p className={styles["cal-dialog__meta"]}>
            {items.length} {noun}
            {items.length === 1 ? "" : "es"}
          </p>
          <ul className={styles["cal-dialog__list"]}>
            {items.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className={styles["cal-dialog__item"]}
                  style={colorVars(item.color)}
                  onClick={() => onOpenItem?.(item)}
                >
                  <span className={styles["cal-dialog__dot"]} aria-hidden="true" />
                  <span className={styles["cal-dialog__item-title"]}>{item.title}</span>
                  {item.extra && <span className={styles["cal-dialog__item-extra"]}>{item.extra}</span>}
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <>
          {onBack && (
            <button type="button" className={styles["cal-dialog__back"]} onClick={onBack}>
              <ChevronLeft size={16}></ChevronLeft>
              Todas las {noun}es este día
            </button>
          )}
          <div className={styles["cal-dialog__heading"]}>
            <h3 id={titleId} className={styles["cal-dialog__title"]}>
              {heading}
            </h3>
            {headingTag && (
              <span className={styles["cal-dialog__tag"]}>
                <Clock size={13} aria-hidden="true" />
                <span>{headingTag}</span>
              </span>
            )}
          </div>
          {meta?.map((line, i) => (
            <p key={i} className={styles["cal-dialog__meta"]}>
              {line}
            </p>
          ))}
          {description ? (
            <p className={styles["cal-dialog__body"]}>{description.trim()}</p>
          ) : (
            <p className={`${styles["cal-dialog__body"]} ${styles["cal-dialog__body--empty"]}`}>
              Sin descripción
            </p>
          )}
          {onOpenDetails && (
            <button
              type="button"
              className={styles["cal-dialog__details"]}
              onClick={onOpenDetails}
            >
              Ver detalle completo
            </button>
          )}
          {actions}
        </>
      )}
    </Modal>
  );
}
