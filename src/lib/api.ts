/**
 * Cliente HTTP hacia el backend.
 *
 * Centraliza dos responsabilidades:
 *  1. `verifySession`: validar con el backend el ID token y obtener la sesión
 *     del usuario (email, nombre, rol, estado).
 *  2. `apiFetch`: realizar peticiones autenticadas adjuntando siempre el ID token.
 *
 * Con `NEXT_PUBLIC_USE_MOCK_API=true` no se realizan peticiones reales: se simula
 * la respuesta del backend (el ID token de Firebase sí se obtiene de verdad).
 *
 * Variables de entorno:
 *  - NEXT_PUBLIC_API_URL: URL base del backend.
 *  - NEXT_PUBLIC_USE_MOCK_API: "true" para usar el modo mock.
 */

import type { User } from "firebase/auth";
import type { AuthSession } from "@/modules/users/types/session";
import type { StudentProfile } from "@/modules/users/types/student-profile";
import type { CalendarEvent } from "@/modules/activities/calendar/types/types";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";
const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK_API === "true";

// Evita desplegar por error con respuestas simuladas.
if (USE_MOCK && process.env.NODE_ENV === "production") {
  throw new Error("El modo mock no puede usarse en producción");
}

/**
 * Pide al backend que valide el ID token y devuelve la sesión del usuario.
 *
 * No usa `apiFetch` a propósito: `apiFetch` redirige a `/login` ante un 401,
 * lo que provocaría un bucle durante el proceso de login.
 *
 * @param user - Usuario autenticado en Firebase.
 * @returns La `AuthSession` si el backend aceptó el token; `null` si lo rechazó (401/403).
 * @throws Error si falla la red o la respuesta no tiene la forma esperada.
 *
 * @example
 * const session = await verifySession(firebaseUser);
 * if (!session) await signOut(auth);
 */
export async function verifySession(user: User): Promise<AuthSession | null> {
  const token = await user.getIdToken();

  if (USE_MOCK) {
    console.log("[mock api] GET /auth/verify", token.slice(0, 20) + "…");
    await new Promise((r) => setTimeout(r, 500)); // simula latencia
    // Payload igual al del backend real. Cambia el email para probar el rechazo.
    return {
      email: "ana.perez@ufromail.cl",
      name: "Ana Perez",
      role: "coordinador",
      status: null,
    };
  }

  const res = await fetch(`${BASE_URL}/auth/verify`, {
    method: "GET",
    headers: { Authorization: `Bearer ${token}` },
  });

  if (res.status === 401 || res.status === 403) return null; // token rechazado
  if (!res.ok) throw new Error(`Error del servidor: ${res.status}`);

  const data = (await res.json()) as Partial<AuthSession>;
  console.log("[api] GET /auth/verify →", res.status, data); // TEMP: depurar respuesta del backend

  if (typeof data?.email !== "string" || typeof data?.name !== "string") {
    throw new Error("Respuesta inválida de /auth/verify");
  }

  return data as AuthSession;
}

/**
 * Envía el perfil del laborante al backend al terminar el onboarding.
 *
 * POST /auth/student/profile — adjunta el ID token de Firebase y el cuerpo
 * con todos los campos acumulados en los pasos 1 y 2.
 *
 * No usa `apiFetch` (mismo motivo que `verifySession`: evitar la redirección
 * a `/login` en medio del registro).
 *
 * @param user - Usuario autenticado en Firebase.
 * @param profile - Datos completos del perfil (paso 1 + paso 2).
 * @throws Error con mensaje apto para la UI si el backend rechaza o falla la red.
 *
 * @example
 * await createStudentProfile(user, profile);
 * router.replace("/");
 */
export async function createStudentProfile(
  user: User,
  profile: StudentProfile,
): Promise<void> {
  const token = await user.getIdToken();

  if (USE_MOCK) {
    console.log("[mock api] POST /auth/student/profile", profile);
    await new Promise((r) => setTimeout(r, 500)); // simula latencia
    return;
  }

  console.log("[api] POST /auth/student/profile ← envío", profile); // TEMP: depurar

  const res = await fetch(`${BASE_URL}/auth/student/profile`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(profile),
  });

  // Lee la respuesta una sola vez para poder loguearla y reutilizar `detail`.
  const body = await res.json().catch(() => null);
  console.log("[api] POST /auth/student/profile →", res.status, body); // TEMP: depurar

  if (res.status === 401 || res.status === 403) {
    throw new Error("Tu sesión expiró. Cierra sesión y vuelve a entrar.");
  }
  if (!res.ok) {
    // FastAPI devuelve el detalle de validación en `detail` (422) o `detail` string.
    const detail = body?.detail;
    const message = Array.isArray(detail)
      ? detail
          .map((d: { msg?: string }) => d.msg)
          .filter(Boolean)
          .join("; ")
      : detail;
    console.log("[api] POST /auth/student/profile ✗", message); // TEMP: depurar
    throw new Error(message || `No se pudo guardar el perfil (${res.status}).`);
  }
}

/* ------------------------------------------------------------------ *
 *  Módulo Google Calendar (Backend FastAPI)                          *
 * ------------------------------------------------------------------ */

export interface BackendCalendarEvent {
  id: string;
  summary: string;
  description?: string | null;
  location?: string | null;
  start_time: string; // ISO 8601
  end_time: string; // ISO 8601
  attendees?: string[];
  time_zone: string;
  html_link?: string | null;
  status?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface BackendCalendarEventCreate {
  summary: string;
  description?: string | null;
  location?: string | null;
  start_time: string; // ISO 8601
  end_time: string; // ISO 8601
  attendees?: string[];
  time_zone?: string;
}

export interface BackendCalendarEventListResponse {
  items: BackendCalendarEvent[];
  total_count: number;
}

function toLocalCalendarString(d: Date, isAllDay: boolean): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  if (isAllDay) return `${y}-${m}-${day}`;
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${y}-${m}-${day}T${hh}:${mm}`;
}

/**
 * Mapea un evento proveniente del backend al formato utilizado por el componente Calendar.
 */
export function mapBackendEventToCalendar(event: BackendCalendarEvent): CalendarEvent {
  const startDate = new Date(event.start_time);
  const endDate = new Date(event.end_time);

  // Considerar todo el día si las horas y minutos son exactamente medianoche
  const isAllDay =
    startDate.getHours() === 0 &&
    startDate.getMinutes() === 0 &&
    endDate.getHours() === 0 &&
    endDate.getMinutes() === 0 &&
    endDate.getTime() > startDate.getTime();

  return {
    id: event.id,
    title: event.summary || "(Sin título)",
    start: toLocalCalendarString(startDate, isAllDay),
    end: toLocalCalendarString(endDate, isAllDay),
    description: event.description ?? undefined,
    location: event.location ?? undefined,
    attendees: event.attendees ?? [],
    htmlLink: event.html_link ?? undefined,
  };
}

/**
 * Convierte un CalendarEvent del frontend en la estructura esperada por POST /calendar/events.
 * Si se provee `currentUserEmail`, garantiza que el creador esté presente en la lista de attendees.
 */
export function mapCalendarToBackendCreate(
  event: CalendarEvent,
  currentUserEmail?: string
): BackendCalendarEventCreate {
  const isAllDay = !event.start.includes("T");

  let startIso: string;
  let endIso: string;

  if (isAllDay) {
    const startDate = new Date(`${event.start}T00:00:00`);
    const endDate = event.end ? new Date(`${event.end}T23:59:59`) : new Date(`${event.start}T23:59:59`);
    startIso = startDate.toISOString();
    endIso = endDate.toISOString();
  } else {
    const startDate = new Date(event.start);
    const endDate = event.end ? new Date(event.end) : new Date(startDate.getTime() + 60 * 60 * 1000);
    startIso = startDate.toISOString();
    endIso = endDate.toISOString();
  }

  const attendees = [...(event.attendees || [])];
  if (currentUserEmail && !attendees.includes(currentUserEmail)) {
    attendees.push(currentUserEmail);
  }

  return {
    summary: event.title,
    description: event.description || null,
    location: event.location || null,
    start_time: startIso,
    end_time: endIso,
    attendees,
    time_zone: "America/Santiago",
  };
}

const now = new Date();
const todayDateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

let mockEventsStore: BackendCalendarEvent[] = [
  {
    id: "mock-1",
    summary: "Reunión de Coordinación VCT",
    description: "Revisión de actividades del semestre y asignación de laborantes.",
    location: "Sala de reuniones VCT, Temuco",
    start_time: `${todayDateStr}T10:00:00-03:00`,
    end_time: `${todayDateStr}T11:30:00-03:00`,
    attendees: ["ana.perez@ufromail.cl", "coordinador@ufrontera.cl"],
    time_zone: "America/Santiago",
    html_link: "https://calendar.google.com",
    status: "confirmed",
  },
  {
    id: "mock-2",
    summary: "Taller Vocacional Liceo Pablo Neruda",
    description: "Taller presencial para difusión de carreras a estudiantes de 4to medio.",
    location: "Liceo Pablo Neruda, Temuco",
    start_time: new Date(Date.now() + 86400000).toISOString(),
    end_time: new Date(Date.now() + 86400000 + 7200000).toISOString(),
    attendees: ["ana.perez@ufromail.cl", "laborante1@ufromail.cl"],
    time_zone: "America/Santiago",
    html_link: "https://calendar.google.com",
    status: "confirmed",
  },
  {
    id: "mock-3",
    summary: "Inducción Nuevos Laborantes",
    description: "Capacitación en uso de plataforma y protocolos institucionales.",
    location: "Laboratorio Central 2",
    start_time: new Date(Date.now() + 172800000).toISOString(),
    end_time: new Date(Date.now() + 172800000 + 5400000).toISOString(),
    attendees: ["ana.perez@ufromail.cl", "laborante2@ufromail.cl"],
    time_zone: "America/Santiago",
    html_link: "https://calendar.google.com",
    status: "confirmed",
  },
  {
    id: "mock-4",
    summary: "Jornada Puertas Abiertas UFRO",
    description: "Visita guiada de colegios por el campus universitario.",
    location: "Campus Andrés Bello, Temuco",
    start_time: new Date(Date.now() + 345600000).toISOString(),
    end_time: new Date(Date.now() + 345600000 + 14400000).toISOString(),
    attendees: ["ana.perez@ufromail.cl", "laborante1@ufromail.cl", "laborante2@ufromail.cl"],
    time_zone: "America/Santiago",
    html_link: "https://calendar.google.com",
    status: "confirmed",
  },
];

/**
 * Obtiene la lista de eventos desde Google Calendar mediante el backend.
 *
 * GET /calendar/events
 *
 * @param user - Usuario autenticado en Firebase (para obtener el ID token).
 * @param options - Rango de fechas opcionales (timeMin, timeMax) y límite de resultados.
 */
export async function getCalendarEvents(
  user: User,
  options?: {
    timeMin?: Date | string;
    timeMax?: Date | string;
    maxResults?: number;
  }
): Promise<CalendarEvent[]> {
  const token = await user.getIdToken();

  if (USE_MOCK) {
    console.log("[mock api] GET /calendar/events", options);
    await new Promise((r) => setTimeout(r, 300));
    let items = [...mockEventsStore];
    if (options?.timeMin) {
      const min = new Date(options.timeMin).getTime();
      items = items.filter((e) => new Date(e.end_time).getTime() >= min);
    }
    if (options?.timeMax) {
      const max = new Date(options.timeMax).getTime();
      items = items.filter((e) => new Date(e.start_time).getTime() <= max);
    }
    return items.map(mapBackendEventToCalendar);
  }

  const queryParams = new URLSearchParams();
  if (options?.timeMin) {
    const minIso = options.timeMin instanceof Date ? options.timeMin.toISOString() : options.timeMin;
    queryParams.set("time_min", minIso);
  }
  if (options?.timeMax) {
    const maxIso = options.timeMax instanceof Date ? options.timeMax.toISOString() : options.timeMax;
    queryParams.set("time_max", maxIso);
  }
  if (options?.maxResults) {
    queryParams.set("max_results", String(options.maxResults));
  }

  const queryString = queryParams.toString();
  const url = `${BASE_URL}/calendar/events${queryString ? `?${queryString}` : ""}`;

  const res = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  if (res.status === 401) {
    throw new Error("Tu sesión expiró. Cierra sesión y vuelve a entrar.");
  }
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    const detail = body?.detail || `Error al obtener eventos (${res.status})`;
    throw new Error(typeof detail === "string" ? detail : JSON.stringify(detail));
  }

  const data = (await res.json()) as BackendCalendarEventListResponse;
  return (data.items || []).map(mapBackendEventToCalendar);
}

/**
 * Crea un nuevo evento en Google Calendar a través del backend.
 * Requiere rol de Coordinador.
 *
 * POST /calendar/events
 */
export async function createCalendarEvent(
  user: User,
  eventData: BackendCalendarEventCreate
): Promise<CalendarEvent> {
  const token = await user.getIdToken();

  if (USE_MOCK) {
    console.log("[mock api] POST /calendar/events", eventData);
    await new Promise((r) => setTimeout(r, 400));
    const newMockEvent: BackendCalendarEvent = {
      id: `mock-${Date.now()}`,
      summary: eventData.summary,
      description: eventData.description,
      location: eventData.location,
      start_time: eventData.start_time,
      end_time: eventData.end_time,
      attendees: eventData.attendees ?? [],
      time_zone: eventData.time_zone || "America/Santiago",
      html_link: "https://calendar.google.com",
      status: "confirmed",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    mockEventsStore.push(newMockEvent);
    return mapBackendEventToCalendar(newMockEvent);
  }

  const res = await fetch(`${BASE_URL}/calendar/events`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(eventData),
  });

  const body = await res.json().catch(() => null);

  if (res.status === 401) {
    throw new Error("Tu sesión expiró. Cierra sesión y vuelve a entrar.");
  }
  if (res.status === 403) {
    throw new Error("Acceso denegado: solo los coordinadores pueden programar actividades.");
  }
  if (!res.ok) {
    const detail = body?.detail;
    const message = Array.isArray(detail)
      ? detail.map((d: { msg?: string }) => d.msg).filter(Boolean).join("; ")
      : detail;
    throw new Error(message || `No se pudo crear la actividad (${res.status}).`);
  }

  return mapBackendEventToCalendar(body as BackendCalendarEvent);
}

/**
 * Elimina un evento de Google Calendar a través del backend.
 * Requiere rol de Coordinador.
 *
 * DELETE /calendar/events/{event_id}
 */
export async function deleteCalendarEvent(user: User, eventId: string): Promise<void> {
  const token = await user.getIdToken();

  if (USE_MOCK) {
    console.log("[mock api] DELETE /calendar/events", eventId);
    await new Promise((r) => setTimeout(r, 300));
    mockEventsStore = mockEventsStore.filter((e) => e.id !== eventId);
    return;
  }

  const res = await fetch(`${BASE_URL}/calendar/events/${eventId}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (res.status === 401) {
    throw new Error("Tu sesión expiró. Cierra sesión y vuelve a entrar.");
  }
  if (res.status === 403) {
    throw new Error("Acceso denegado: solo los coordinadores pueden eliminar actividades.");
  }
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.detail || `No se pudo eliminar la actividad (${res.status}).`);
  }
}

