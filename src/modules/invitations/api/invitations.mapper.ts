/**
 * Mappers entre los DTOs de `invitation_schema.py` y el `Invitation` que usa
 * la UI. Funciones puras (sin red ni estado), fáciles de testear.
 */

import type { Invitation, InvitationActivity } from "./invitations.types";
import type { InvitationActivityDTO, InvitationDTO } from "./invitations.dto";

/** Backend → UI. */
export function toInvitationActivity(dto: InvitationActivityDTO): InvitationActivity {
  return {
    id: dto.activity_id,
    type: dto.activity_type,
    status: dto.activity_status,
    start: dto.activity_start_datetime,
    end: dto.activity_end_datetime,
    hourlyPayment: dto.activity_hourly_payment,
  };
}

/** Backend → UI. */
export function toInvitation(dto: InvitationDTO): Invitation {
  return {
    id: dto.id_invitation,
    activityId: dto.activity_id,
    staffId: dto.staff_id,
    status: dto.status,
    sentAt: dto.sent_at,
    respondedAt: dto.responded_at,
    activity: toInvitationActivity(dto.activity),
    staffName: dto.staff_name,
    staffEmail: dto.staff_email,
    degreeName: dto.degree_name,
  };
}
