"use client";

/**
 * Lista paginada de asistentes de la actividad.
 *
 * Cada fila muestra el laborante (`LaboranteIdentity`, con perfil si se
 * cargó) y, cuando hay datos de asistencia, el tag de estado
 * (`attendanceStatusTag--{status}`, vía template literal sobre el módulo de
 * estilos de la ficha). Con perfil, el nombre abre la ficha del laborante en
 * una hoja apilada (`onSelectProfile`).
 */
import { LaboranteIdentity } from "@/modules/student-staff/components/LaboranteIdentity/LaboranteIdentity";
import type { StaffProfileResponse } from "@/modules/student-staff/types/student-profile";
import type { AttendanceStatus } from "@/modules/attendance/types/attendance";
import { ATTENDANCE_STATUS_LABELS } from "@/modules/attendance/lib/attendance";
import type { Invitation } from "@/modules/invitations/api";

import styles from "../ActivityDetail.module.css";

interface AttendeesListProps {
  /** Página actual (ya recortada por el paginador). */
  attendees: readonly string[];
  staffProfiles: readonly StaffProfileResponse[];
  /** Invitaciones aceptadas: completan nombre/carrera si falta el perfil. */
  acceptedInvitations?: readonly Invitation[];
  statusByEmail: ReadonlyMap<string, AttendanceStatus>;
  /** `true` solo si la asistencia cargó (evita tags «Pendiente» falsos). */
  showStatus: boolean;
  /** Abre el perfil del laborante en una hoja apilada (click en el nombre). */
  onSelectProfile?: (profile: StaffProfileResponse) => void;
}

export default function AttendeesList({
  attendees,
  staffProfiles,
  acceptedInvitations,
  statusByEmail,
  showStatus,
  onSelectProfile,
}: AttendeesListProps) {
  return (
    <ul className={styles.attendees}>
      {attendees.map((email) => {
        const lowerEmail = email.toLowerCase();
        const profile = staffProfiles.find(
          (staff) => staff.user_email.toLowerCase() === lowerEmail,
        );
        const accepted = acceptedInvitations?.find(
          (inv) => inv.staffEmail?.toLowerCase() === lowerEmail,
        );
        const attendanceStatus = statusByEmail.get(lowerEmail) ?? "pending";

        return (
          <li key={email} className={styles.attendee}>
            <LaboranteIdentity
              email={email}
              name={profile?.user_name ?? accepted?.staffName}
              lastname={profile?.user_lastname}
              degree={
                profile?.degree?.degree_name ?? accepted?.degreeName ?? null
              }
              // Solo hay perfil para laborantes aprobados: sin él la fila
              // queda sin enlace (no hay nada que abrir).
              onNameClick={
                profile && onSelectProfile
                  ? () => onSelectProfile(profile)
                  : undefined
              }
            />
            {showStatus && (
              <span
                className={`${styles.attendanceStatusTag} ${styles[`attendanceStatusTag--${attendanceStatus}`]}`}
              >
                {ATTENDANCE_STATUS_LABELS[attendanceStatus]}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
