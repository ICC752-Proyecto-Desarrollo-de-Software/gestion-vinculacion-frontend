"use client";

/**
 * Laborantes con invitación directa aún pendiente de respuesta.
 *
 * Se muestra en la pestaña «Asistentes» entre el botón de invitar y la lista
 * de asistentes, para que el coordinador sepa a quiénes no volver a invitar.
 * Solo pinta contenido si hay al menos una invitación en estado `pendiente`.
 */
import { LaboranteIdentity } from "@/modules/student-staff/components/LaboranteIdentity/LaboranteIdentity";
import type { StaffProfileResponse } from "@/modules/student-staff/types/student-profile";
import type { Invitation } from "@/modules/invitations/api";

import styles from "../ActivityDetail.module.css";

interface PendingInvitationsListProps {
  invitations: readonly Invitation[];
  staffProfiles: readonly StaffProfileResponse[];
  /** Abre el perfil del laborante en una hoja apilada (click en el nombre). */
  onSelectProfile?: (profile: StaffProfileResponse) => void;
}

export default function PendingInvitationsList({
  invitations,
  staffProfiles,
  onSelectProfile,
}: PendingInvitationsListProps) {
  const pending = invitations.filter(
    (invitation) => invitation.status === "pendiente",
  );

  if (pending.length === 0) return null;

  return (
    <section
      className={styles.pendingInvitations}
      aria-label="Invitaciones pendientes"
    >
      <div className={styles["pendingInvitations__header"]}>
        <h3 className={styles["pendingInvitations__title"]}>
          Invitaciones pendientes
        </h3>
        <span
          className={styles["pendingInvitations__count"]}
          aria-label={`${pending.length} pendiente(s)`}
        >
          {pending.length}
        </span>
      </div>
      <p className={styles["pendingInvitations__hint"]}>
        Aún no aceptan ni rechazan la invitación; evita volver a invitarlos.
      </p>

      <ul className={styles["pendingInvitations__list"]}>
        {pending.map((invitation) => {
          const email = invitation.staffEmail ?? "";
          const profile = email
            ? staffProfiles.find(
                (staff) =>
                  staff.user_email.toLowerCase() === email.toLowerCase(),
              )
            : undefined;
          const name =
            invitation.staffName ??
            profile?.user_name ??
            (!email ? "Laborante invitado" : null);
          const lastname = invitation.staffName
            ? null
            : (profile?.user_lastname ?? null);
          const degree =
            invitation.degreeName ?? profile?.degree?.degree_name ?? null;

          return (
            <li key={invitation.id} className={styles.pendingInvitation}>
              <LaboranteIdentity
                email={email}
                name={name}
                lastname={lastname}
                degree={degree}
                onNameClick={
                  profile && onSelectProfile
                    ? () => onSelectProfile(profile)
                    : undefined
                }
              />
              <span
                className={`${styles.attendanceStatusTag} ${styles["attendanceStatusTag--pending"]}`}
              >
                Pendiente
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
