"use client";

/**
 * Side sheet con el perfil completo de un laborante (vista coordinador).
 *
 * Se abre desde las filas del directorio de `/laborantes` (click en el
 * nombre). Composición:
 *
 *  - **Ficha**: datos del perfil que la página ya tiene en memoria
 *    (`StaffProfileResponse`), sin fetch propio.
 *  - **Comentario + fecha de carga + grilla**: una sola consulta
 *    `GET /student-staff/availability/staff/{id}` vía
 *    `useStaffAvailabilityById` (periodo vigente). Un 404 significa que el
 *    laborante no cargó la planilla: filas en `—` y el bloque de horario con
 *    su mensaje de "sin planilla".
 *  - **Chip "Ocupado ahora"**: `useStaffAvailability` (mismo hook que usa
 *    `InviteLaborantes`) con una ventana de 5 minutos desde el momento en
 *    que se abrió el sheet.
 *
 * Solo lectura: sin acciones en el footer. Fuera de una pila cierra con
 * Escape/backdrop/botón × (lo aporta el `Modal` subyacente al `SideSheet`);
 * apilado sobre otra hoja (p. ej. el detalle de una actividad) el × se
 * reemplaza por un botón «Volver» de solo ícono y la hoja inferior se
 * desplaza a la derecha.
 */

import { useMemo, type ReactNode } from "react";
import {
  Building2,
  CalendarDays,
  Clock,
  GraduationCap,
  IdCard,
  MessageCircleMore,
  Phone,
} from "lucide-react";

import SideSheet from "@/components/ui/SideSheet/SideSheet";
import { useSheetStack } from "@/components/ui/SheetStack/SheetStack";
import ProfileSchedule from "@/modules/student-staff/components/ProfileSchedule/ProfileSchedule";
import { useStaffAvailabilityById } from "@/modules/student-staff/hooks/useStaffAvailabilityById";
import { useStaffAvailability } from "@/modules/student-staff/hooks/useStaffAvailability";
import { getCurrentAcademicPeriod } from "@/modules/student-staff/lib/period";
import type { StaffProfileResponse } from "@/modules/student-staff/types/student-profile";
import styles from "./LaboranteSheet.module.css";

export interface LaboranteSheetProps {
  /** Perfil mostrado; `null` cierra el panel. */
  staff: StaffProfileResponse | null;
  onClose: () => void;
}

const MESES = [
  "Ene", "Feb", "Mar", "Abr", "May", "Jun",
  "Jul", "Ago", "Sep", "Oct", "Nov", "Dic",
];

/**
 * `"2000-05-12"` → `"12 May 2000"`.
 *
 * Se leen los componentes del string en vez de usar `new Date(iso)`: esa
 * conversión es UTC y en horarios negativos (Chile) retrocedería un día.
 */
function formatDateOnly(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return iso;
  return `${d} ${MESES[m - 1]} ${y}`;
}

/** ISO con hora (`2026-03-01T09:00:00Z`) → `"1 Mar 2026 • 09:00 hrs"`. */
function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${date.getDate()} ${MESES[date.getMonth()]} ${date.getFullYear()} • ${hh}:${mm} hrs`;
}

/** Fila de la ficha: etiqueta con icono + valor (o `—` si no hay dato). */
function DetailRow({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value?: string | null;
}) {
  const text = value?.trim() || "—";
  return (
    <div className={styles["detail__row"]}>
      <span className={styles["detail__label"]}>
        {icon}
        {label}
      </span>
      <span
        className={`${styles["detail__value"]} ${
          text === "—" ? styles["detail__value--empty"] : ""
        }`}
      >
        {text}
      </span>
    </div>
  );
}

export default function LaboranteSheet({ staff, onClose }: LaboranteSheetProps) {
  // Con la hoja de detalle debajo (pila del SheetStackProvider) el cierre es
  // «Volver»: mismo handler, otro affordance en la cabecera.
  const { depth } = useSheetStack();
  const stacked = depth > 0;

  // Periodo académico vigente: fijo durante la vida del sheet.
  const period = useMemo(() => getCurrentAcademicPeriod(), []);

  const { schedule, loading, error, refresh } = useStaffAvailabilityById({
    staffId: staff?.id_staff ?? null,
    year: period.year,
    semester: period.semester,
  });

  // Ocupación "ahora": ventana de 5 minutos calculada al abrir el sheet,
  // estable para no re-disparar el chequeo en cada render.
  const range = useMemo(() => {
    if (!staff) return null;
    const start = new Date();
    const end = new Date(start.getTime() + 5 * 60 * 1000);
    return { start: start.toISOString(), end: end.toISOString() };
  }, [staff]);

  const laborantes = useMemo(() => (staff ? [staff] : []), [staff]);
  const { busyStaffIds, loading: busyLoading } = useStaffAvailability({
    laborantes,
    startDateTime: range?.start,
    endDateTime: range?.end,
  });

  const isBusy =
    typeof staff?.id_staff === "number" && busyStaffIds.has(staff.id_staff);

  const fullName = staff
    ? `${staff.user_name ?? ""} ${staff.user_lastname ?? ""}`.trim()
    : "";
  const comment = schedule?.schedule_comments?.trim() || null;

  return (
    <SideSheet
      open={staff !== null}
      onClose={onClose}
      focusKey={staff ? String(staff.id_staff ?? staff.user_email) : undefined}
      onBack={stacked ? onClose : undefined}
    >
      {staff && (
        <div className={styles.detail}>
          <header className={styles.header}>
            <div className={styles.identity}>
              <span className={styles.avatar} aria-hidden="true">
                {staff.user_email ? staff.user_email.charAt(0).toUpperCase() : "?"}
              </span>
              <div className={styles["identity__text"]}>
                <h1 className={styles.title}>{fullName || staff.user_email}</h1>
                <p className={styles.email}>{staff.user_email}</p>
              </div>
            </div>

            {/* Ocupación en los próximos 5 minutos */}
            {!busyLoading && staff.id_staff != null && (
              <span
                className={`${styles.busy} ${
                  isBusy ? styles["busy--on"] : styles["busy--off"]
                }`}
              >
                <span className={styles["busy__dot"]} />
                {isBusy ? "Ocupado ahora" : "Libre ahora"}
              </span>
            )}
          </header>

          <section className={styles.section}>
            <DetailRow
              icon={<IdCard size={18} aria-hidden="true" />}
              label="RUT"
              value={staff.rut}
            />
            <DetailRow
              icon={<Phone size={18} aria-hidden="true" />}
              label="Teléfono"
              value={staff.user_phone}
            />
            <DetailRow
              icon={<CalendarDays size={18} aria-hidden="true" />}
              label="Fecha de nacimiento"
              value={staff.birth_date ? formatDateOnly(staff.birth_date) : null}
            />
            <DetailRow
              icon={<GraduationCap size={18} aria-hidden="true" />}
              label="Matrícula"
              value={staff.enrollment_number}
            />
            <DetailRow
              icon={<GraduationCap size={18} aria-hidden="true" />}
              label="Carrera"
              value={staff.degree?.degree_name}
            />
            <DetailRow
              icon={<Building2 size={18} aria-hidden="true" />}
              label="Facultad"
              value={staff.degree?.faculty_name}
            />
          </section>

          <section className={styles.section}>
            <h2 className={styles["section__title"]}>
              Horario académico · {period.year}-{period.semester}
            </h2>

            <DetailRow
              icon={<MessageCircleMore size={18} aria-hidden="true" />}
              label="Comentario"
              value={loading ? "Cargando…" : comment}
            />
            <DetailRow
              icon={<Clock size={18} aria-hidden="true" />}
              label="Planilla cargada"
              value={
                schedule?.schedule_uploaded_at
                  ? formatDateTime(schedule.schedule_uploaded_at)
                  : null
              }
            />

            <ProfileSchedule
              schedule={schedule}
              loading={loading}
              error={error}
              onRefresh={refresh}
            />
          </section>
        </div>
      )}
    </SideSheet>
  );
}
