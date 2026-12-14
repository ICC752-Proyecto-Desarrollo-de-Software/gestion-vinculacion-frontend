/**
 * Implementación simulada de la API de invitaciones directas.
 *
 * Es una fábrica: no ejecuta nada al importarse. El estado (invitaciones)
 * vive en el closure, como el resto de los mocks.
 *
 * Qué cubre:
 *  - Semillas sobre las actividades de `activities.mock.ts` (se resuelven vía
 *    `getMockActivity`) con los tres estados (`pendiente`/`aceptada`/
 *    `rechazada`) para recorrer toda la UI. Respetan los invariantes del
 *    backend: el laborante de sesión (staff 1) no tiene invitaciones en
 *    actividades ya asignadas, y su aceptada (`mock-5`) sí está asignada.
 *  - `listMine` devuelve las invitaciones del laborante de sesión mock
 *    (`MY_STAFF_ID`, igual que el resto de mocks: la identidad no la resuelve
 *    el backend simulado).
 *  - `create` con 400/404 (actividad/laborante inexistente), 403 (perfil no
 *    aprobado), 409 (actividad no disponible, laborante ya asignado o
 *    invitación ya aceptada).
 *  - `respond` con 404/403/409 (invitación ajena, ya respondida o actividad
 *    no disponible — p. ej. `mock-12`, cancelada), igual que
 *    `invitation_service.py`. Al aceptar llama a `assignMockActivity` (crea la
 *    participación, como `_sync_participation_on_accept`).
 *
 * Simulación de errores (patrón `application-calls`), vía `localStorage`:
 *  - `vct.mock.invitations.force-403` → cualquier operación falla con 403.
 *  - `vct.mock.invitations.force-409` → cualquier operación falla con 409.
 */

import { ApiError } from "@/lib/api/errors";
import { createLogger } from "@/lib/api/logger";
import { simulateLatency } from "@/lib/api/mock";
import {
  assignMockActivity,
  getMockActivity,
  isMockAssigned,
} from "@/modules/activities/api/activities.mock";
import { isActivityEnded } from "@/modules/activities/lib/date";
import { formatStaffLabel, staffMention } from "../lib/staff-reference";
import type {
  Invitation,
  InvitationAnswer,
  InvitationsApi,
  InvitationStatus,
} from "./invitations.types";

const logger = createLogger("invitations.mock");

/** Flags de error simulado (ver doc del archivo). */
const FORCE_403_KEY = "vct.mock.invitations.force-403";
const FORCE_409_KEY = "vct.mock.invitations.force-409";

function readFlag(key: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(key) === "true";
  } catch {
    return false;
  }
}

/** Lanza el error simulado si el flag correspondiente está activo. */
function assertNoForcedError(): void {
  if (readFlag(FORCE_403_KEY)) {
    throw new ApiError(403, "Acceso denegado: no tienes permiso para esta acción.");
  }
  if (readFlag(FORCE_409_KEY)) {
    throw new ApiError(409, "Conflicto: el estado actual no lo permite (simulado).");
  }
}

/** Laborante de la sesión mock: recibe las invitaciones de ejemplo. */
const MY_STAFF_ID = 1;

/** Catálogo de laborantes simulados (espejo mínimo de `student-staff.mock`). */
const STAFF_CATALOG = new Map<number, { email: string; approved: boolean }>([
  [1, { email: "camila.rojas@ufromail.cl", approved: true }],
  [2, { email: "diego.muñoz@ufromail.cl", approved: true }],
  [3, { email: "fernanda.soto@ufromail.cl", approved: true }],
  [4, { email: "ignacio.perez@ufromail.cl", approved: true }],
  [5, { email: "macarena.rios@ufromail.cl", approved: true }],
  [6, { email: "rodrigo.fuentes@ufromail.cl", approved: true }],
  [7, { email: "sofia.herrera@ufromail.cl", approved: true }],
  [8, { email: "valentina.castro@ufromail.cl", approved: true }],
  [10, { email: "pendiente.uno@ufromail.cl", approved: false }],
  [11, { email: "pendiente.dos@ufromail.cl", approved: false }],
]);

const STAFF_NAMES = new Map<number, { name: string; degree: string }>([
  [1, { name: "Camila Rojas", degree: "Ingeniería Civil Informática" }],
  [2, { name: "Diego Muñoz", degree: "Contador Público Auditor" }],
  [3, { name: "Fernanda Soto", degree: "Pedagogía en Educación Básica" }],
  [4, { name: "Ignacio Pérez", degree: "Derecho" }],
  [5, { name: "Macarena Ríos", degree: "Medicina" }],
  [6, { name: "Rodrigo Fuentes", degree: "Psicología" }],
  [7, { name: "Sofía Herrera", degree: "Biología" }],
  [8, { name: "Valentina Castro", degree: "Arquitectura" }],
]);

function staffLabel(staffId: number): string | null {
  const meta = STAFF_NAMES.get(staffId);
  const staff = STAFF_CATALOG.get(staffId);
  return formatStaffLabel({ name: meta?.name, email: staff?.email });
}

function daysAgo(days: number): string {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

function hoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

export function createInvitationsMockApi(): InvitationsApi {
  /** Estado del "backend" mock: invitaciones en esta sesión de navegador. */
  const store: Invitation[] = buildSeeds();

  /** `true` si la actividad sigue programada y no ha terminado (servicio real). */
  function isAvailable(activityId: string): boolean {
    const activity = getMockActivity(activityId);
    return (
      activity !== undefined &&
      activity.activity_status === "programada" &&
      !isActivityEnded(activity.start_datetime, activity.end_datetime)
    );
  }

  /** Adjunta título/ubicación como hace la capa HTTP (cruce con /activities/). */
  function withActivityDetails(invitation: Invitation): Invitation {
    const activity = getMockActivity(invitation.activityId);
    return activity
      ? {
          ...invitation,
          activityTitle: activity.title,
          activityLocation: activity.location ?? null,
        }
      : invitation;
  }

  async function create(
    _user: unknown,
    { activityId, staffIds }: { activityId: string; staffIds: number[] },
  ): Promise<Invitation[]> {
    logger.debug("POST /application-call/invitations/", { activityId, staffIds });
    await simulateLatency(400);
    assertNoForcedError();

    if (staffIds.length === 0) {
      throw new ApiError(400, "Debe indicar al menos un laborante para invitar.");
    }

    const activity = getMockActivity(activityId);
    if (!activity) {
      throw new ApiError(404, `La actividad con id ${activityId} no existe en el sistema.`);
    }
    if (!isAvailable(activityId)) {
      throw new ApiError(
        409,
        "La actividad no está disponible para invitar: debe estar programada y no haber terminado.",
      );
    }

    const uniqueIds = [...new Set(staffIds)];
    const created: Invitation[] = [];

    for (const staffId of uniqueIds) {
      const staff = STAFF_CATALOG.get(staffId);
      const mention = staffMention(staffId, staffLabel(staffId));
      if (!staff) {
        throw new ApiError(404, `No se encontró el ${mention}.`);
      }
      if (!staff.approved) {
        throw new ApiError(403, `El perfil del ${mention} no está aprobado.`);
      }
      // Solo el laborante de sesión tiene participaciones en el mock.
      if (staffId === MY_STAFF_ID && isMockAssigned(activityId)) {
        throw new ApiError(
          409,
          `El ${mention} ya está asignado a esta actividad.`,
        );
      }

      const existing = store.find(
        (inv) => inv.activityId === activityId && inv.staffId === staffId,
      );
      if (existing?.status === "aceptada") {
        throw new ApiError(
          409,
          `El ${mention} ya aceptó una invitación para esta actividad.`,
        );
      }

      const sentAt = new Date().toISOString();
      if (existing) {
        // Reenvío: reutiliza la fila y la vuelve a pendiente (servicio real).
        existing.status = "pendiente";
        existing.sentAt = sentAt;
        existing.respondedAt = null;
        created.push(existing);
      } else {
        const meta = STAFF_NAMES.get(staffId);
        const invitation: Invitation = {
          id: nextId(),
          activityId,
          staffId,
          status: "pendiente",
          sentAt,
          respondedAt: null,
          activity: {
            id: activity.id_activity,
            type: activity.activity_type,
            status: activity.activity_status,
            start: activity.start_datetime,
            end: activity.end_datetime,
            hourlyPayment: activity.activity_hourly_payment ?? null,
          },
          staffName: meta?.name ?? null,
          staffEmail: staff.email,
          degreeName: meta?.degree ?? null,
          activityTitle: activity.title,
          activityLocation: activity.location ?? null,
        };
        store.push(invitation);
        created.push(invitation);
      }
    }

    return created.map((inv) => ({ ...inv }));
  }

  async function listMine(): Promise<Invitation[]> {
    logger.debug("GET /application-call/invitations/me");
    await simulateLatency(300);
    assertNoForcedError();
    return store
      .filter((inv) => inv.staffId === MY_STAFF_ID)
      .sort((a, b) => new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime())
      .map(withActivityDetails);
  }

  async function listByActivity(
    _user: unknown,
    activityId: string,
  ): Promise<Invitation[]> {
    logger.debug(`GET /application-call/invitations/activity/${activityId}`);
    await simulateLatency(300);
    assertNoForcedError();
    if (!getMockActivity(activityId)) {
      throw new ApiError(404, `La actividad con id ${activityId} no existe en el sistema.`);
    }
    return store
      .filter((inv) => inv.activityId === activityId)
      .sort((a, b) => new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime());
  }

  async function respond(
    _user: unknown,
    invitationId: number,
    status: InvitationAnswer,
  ): Promise<Invitation> {
    logger.debug(`PATCH /application-call/invitations/${invitationId}`, status);
    await simulateLatency(350);
    assertNoForcedError();

    const invitation = store.find((inv) => inv.id === invitationId);
    if (!invitation) {
      throw new ApiError(404, `La invitación con id ${invitationId} no existe.`);
    }
    if (invitation.staffId !== MY_STAFF_ID) {
      throw new ApiError(403, "La invitación no pertenece al laborante autenticado.");
    }
    if (invitation.status !== "pendiente") {
      throw new ApiError(409, "La invitación ya fue respondida.");
    }
    if (!isAvailable(invitation.activityId)) {
      throw new ApiError(
        409,
        "La actividad no está disponible para responder: debe estar programada y no haber terminado.",
      );
    }

    invitation.status = status;
    invitation.respondedAt = new Date().toISOString();

    // Como `_sync_participation_on_accept`: aceptar crea la participación,
    // así la actividad aparece en «Mis actividades asignadas».
    if (status === "aceptada") {
      assignMockActivity(invitation.activityId);
    }

    return { ...invitation };
  }

  // El contrato exige `User` de Firebase; el mock solo necesita los argumentos.
  return {
    create: create as InvitationsApi["create"],
    listMine: listMine as InvitationsApi["listMine"],
    listByActivity: listByActivity as InvitationsApi["listByActivity"],
    respond: respond as InvitationsApi["respond"],
  };
}

/** Contador de ids simulados: las semillas lo incrementan y sigue desde ahí. */
let idCounter = 0;
function nextId(): number {
  return ++idCounter;
}

/**
 * Semillas iniciales. Se recalculan por fábrica para que cada instancia de
 * mock parte limpio (patrón del resto de módulos).
 */
function buildSeeds(): Invitation[] {
  const seeds: Array<{
    activityId: string;
    staffId: number;
    status: InvitationStatus;
    sentAt: string;
    respondedAt: string | null;
  }> = [
    // mock-4 (en 4 días): el coordinador ve una actividad con los 3 estados.
    // El pendiente es staff 4: staff 1 ya está asignado a mock-4 (el backend
    // rechaza invitar a un asignado).
    { activityId: "mock-4", staffId: 4, status: "pendiente", sentAt: hoursAgo(2), respondedAt: null },
    { activityId: "mock-4", staffId: 2, status: "aceptada", sentAt: hoursAgo(30), respondedAt: hoursAgo(28) },
    { activityId: "mock-4", staffId: 3, status: "rechazada", sentAt: hoursAgo(31), respondedAt: hoursAgo(29) },
    // "Mis invitaciones" (laborante de sesión, staff 1): pendiente, aceptada y
    // rechazada, todas en actividades futuras y no asignadas (invariantes del
    // backend), más una pendiente sobre la cancelada `mock-12` para observar
    // el 409 al responder.
    { activityId: "mock-3", staffId: 1, status: "pendiente", sentAt: hoursAgo(5), respondedAt: null },
    { activityId: "mock-12", staffId: 1, status: "pendiente", sentAt: hoursAgo(6), respondedAt: null },
    { activityId: "mock-5", staffId: 1, status: "aceptada", sentAt: daysAgo(2), respondedAt: daysAgo(1) },
    { activityId: "mock-7", staffId: 1, status: "rechazada", sentAt: daysAgo(3), respondedAt: daysAgo(3) },
  ];

  const built = seeds.flatMap((seed) => {
    const activity = getMockActivity(seed.activityId);
    if (!activity) return [];
    const meta = STAFF_NAMES.get(seed.staffId);
    const staff = STAFF_CATALOG.get(seed.staffId);
    const invitation: Invitation = {
      id: ++idCounter,
      activityId: seed.activityId,
      staffId: seed.staffId,
      status: seed.status,
      sentAt: seed.sentAt,
      respondedAt: seed.respondedAt,
      activity: {
        id: activity.id_activity,
        type: activity.activity_type,
        status: activity.activity_status,
        start: activity.start_datetime,
        end: activity.end_datetime,
        hourlyPayment: activity.activity_hourly_payment ?? null,
      },
      staffName: meta?.name ?? null,
      staffEmail: staff?.email ?? null,
      degreeName: meta?.degree ?? null,
      activityTitle: activity.title,
      activityLocation: activity.location ?? null,
    };
    return [invitation];
  });

  return built;
}
