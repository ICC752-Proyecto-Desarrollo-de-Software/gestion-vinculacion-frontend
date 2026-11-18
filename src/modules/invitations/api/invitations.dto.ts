/**
 * DTOs de invitaciones directas: espejos de `invitation_schema.py`
 * (`InvitationCreateRequest`, `InvitationRespondRequest`, `InvitationResponse`).
 *
 * Solo los usa la capa API/mapper; la UI trabaja con `invitations.types`.
 */

import type {
  ActivityStatus,
  ActivityType,
} from "@/modules/activities/types/activity";
import type { InvitationStatus } from "./invitations.types";

/** `InvitationActivityResponse` del backend. */
export interface InvitationActivityDTO {
  activity_id: string;
  activity_type: ActivityType;
  activity_status: ActivityStatus;
  activity_start_datetime: string;
  activity_end_datetime: string;
  activity_hourly_payment: number | null;
}

/** `InvitationResponse` del backend. */
export interface InvitationDTO {
  id_invitation: number;
  activity_id: string;
  staff_id: number;
  status: InvitationStatus;
  sent_at: string;
  responded_at: string | null;
  activity: InvitationActivityDTO;
  staff_name: string | null;
  staff_email: string | null;
  degree_name: string | null;
}

/** `InvitationCreateRequest` del backend. */
export interface InvitationCreateDTO {
  activity_id: string;
  staff_ids: number[];
}

/** `InvitationRespondRequest` del backend. */
export interface InvitationRespondDTO {
  status: "aceptada" | "rechazada";
}
