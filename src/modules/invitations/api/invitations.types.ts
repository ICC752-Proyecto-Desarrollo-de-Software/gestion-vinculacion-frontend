import type { User } from "firebase/auth";
import type {
  ActivityStatus,
  ActivityType,
} from "@/modules/activities/types/activity";

/** Estado de una invitación directa. Espejo del enum `InvitationStatus`. */
export type InvitationStatus = "pendiente" | "aceptada" | "rechazada";

/** Únicas respuestas que puede enviar el laborante a una invitación. */
export type InvitationAnswer = "aceptada" | "rechazada";

/**
 * Resumen de la actividad invitada. Espejo de `InvitationActivityResponse`
 * del backend (no incluye título ni ubicación: se cruzan aparte).
 */
export interface InvitationActivity {
  /** `activities.id_activity` (string de Google Calendar). */
  id: string;
  type: ActivityType;
  status: ActivityStatus;
  /** ISO 8601. */
  start: string;
  /** ISO 8601. */
  end: string;
  /** Valor en CLP por hora, si la actividad lo define. */
  hourlyPayment: number | null;
}

/** Invitación directa tal como la consume la UI (tras el mapper). */
export interface Invitation {
  id: number;
  /** Actividad invitada (`activities.id_activity`). */
  activityId: string;
  staffId: number;
  status: InvitationStatus;
  /** ISO 8601; último envío o reenvío. */
  sentAt: string;
  /** ISO 8601; `null` mientras está pendiente. */
  respondedAt: string | null;
  activity: InvitationActivity;
  staffName: string | null;
  staffEmail: string | null;
  degreeName: string | null;
  /**
   * Título/ubicación de la actividad: el DTO del backend no los trae, así que
   * la capa HTTP los completa cruzando `GET /activities/` (mejor esfuerzo;
   * si el cruce falla, la vista usa un fallback).
   */
  activityTitle?: string;
  activityLocation?: string | null;
}

/** Laborante marcado en el paso «Invitar laborantes» del formulario. */
export interface InvitedTarget {
  email: string;
  /** `student_staff.id_staff`; `undefined` si el perfil aún no lo expone. */
  staffId?: number;
}

/** Body de `POST /application-call/invitations/`. */
export interface CreateInvitationsInput {
  activityId: string;
  staffIds: number[];
}

/**
 * Contrato de la API de invitaciones directas.
 *
 * Lo implementan `invitations.api.ts` (backend real) y `invitations.mock.ts`
 * (simulado). La UI solo conoce estos tipos.
 */
export interface InvitationsApi {
  /**
   * POST /application-call/invitations/ — crea o reenvía invitaciones a una
   * actividad. Solo coordinador; la actividad debe estar programada y sin
   * terminar.
   */
  create(user: User, input: CreateInvitationsInput): Promise<Invitation[]>;

  /**
   * GET /application-call/invitations/me — invitaciones del laborante
   * autenticado. `signal` cancela la petición (y el cruce con `GET /activities/`)
   * si el consumidor se desmonta.
   */
  listMine(user: User, signal?: AbortSignal): Promise<Invitation[]>;

  /** GET /application-call/invitations/activity/{activity_id} — solo coordinador. */
  listByActivity(user: User, activityId: string): Promise<Invitation[]>;

  /**
   * PATCH /application-call/invitations/{invitation_id} — aceptar o rechazar.
   * Solo laborante; la invitación debe estar pendiente y la actividad
   * disponible. Aceptar crea/reactiva la participación en la actividad.
   */
  respond(
    user: User,
    invitationId: number,
    status: InvitationAnswer,
  ): Promise<Invitation>;
}
