# Módulo `application-calls` (Convocatorias)

Contrato de datos y acceso a `POST/GET /application-call/` del backend
(`gestion-vinculacion-backend`, módulo `app/modules/application_call/`).

## Endpoints usados (reales)

| Método | Ruta | Rol | Uso |
|---|---|---|---|
| `POST` | `/application-call/` | coordinador | Abrir convocatoria (`{ activity_id, degree_ids }`; `degree_ids: []`/`null` = todas las carreras). `409` si la actividad ya tiene convocatoria. |
| `GET` | `/application-call/` | coordinador | Listado con `counts` por estado (Fase 2: badge en el detalle del calendario). |
| `POST` | `/application-call/{id}/applications` | laborante | Responder `{ status: "aceptada" \| "rechazada" }`. `403` perfil no aprobado / carrera no convocada, `409` convocatoria cerrada, `404` inexistente. |
| `GET` | `/application-call/{id}/applications` | coordinador | Postulaciones ordenadas por `responded_at ASC` (modal de gestión). |
| `PATCH` | `/application-call/{id}/applications` | coordinador | Selección masiva `{ selected_ids }` (IDs de postulación) → cierra la convocatoria. `409` si ya estaba cerrada. |
| `PATCH` | `/application-call/{id}/applications/{application_id}` | coordinador | Cambia el estado de una postulación (`{ status }`, ver diagrama en el plan). `400` transición inválida, `404` inexistente, `409` ya en `activity_staff` / convocatoria cerrada. |
| `GET` | `/application-call/available` | laborante | Convocatorias abiertas aplicables a su perfil, con `my_status` (`null` si no respondió). El frontend cruza `GET /activities/` para completar el resumen de la actividad. |

`activity_id` es el **string** de Google Calendar (`activities.id_activity`);
el backend ya lo acepta como `str` (el viejo `hashActivityId()` ya no aplica).

## Aprobación individual y cierre explícito

La UI separa dos acciones que antes dependían del cierre masivo:

- **Aprobar postulación** (panel de `CallApplicantsModal`/
  `CallApplicantsSheet`): por fila, visible cuando la
  postulación está `aceptada`. Usa
  `PATCH /application-call/{id}/applications/{application_id}` con
  `{ status: "seleccionada" }`. **No cambia `call_status`**: la convocatoria
  sigue abierta y el laborante entra a `activity_staff`.
- **Cerrar convocatoria** (tarjeta de `CoordinadorInvitations` o pestaña
  «Convocatoria» de `ActivityDetail`, vía `hooks/useCloseCall.ts`): llama a
  `closeCall(user, idCall)`, que encapsula el
  `PATCH /application-call/{id}/applications` con `{ selected_ids: [] }`.
  Las aceptadas no aprobadas pasan a `en_espera`; las ya `seleccionada` se
  mantienen. Si la convocatoria ya estaba cerrada, el backend responde `409`.

`closeCall` existe en el contrato `ApplicationCallsApi` y en ambos backends
(HTTP y mock) para que la UI no dependa del detalle del payload masivo.
«Confirmar selección y cerrar» del panel se conserva como cierre con selección
masiva. Aprobar una fila nunca cierra la convocatoria.

### Panel de postulaciones compartido (modal y sheet)

El contenido de la gestión de postulaciones vive en
`components/CallApplicantsPanel/` (`Badge`, `Stats`, `Body`, `Footer`) con
el estado y las acciones en `hooks/useCallApplicants.ts` (carga vía
`listApplications`, selección múltiple, mutaciones T2/T3 y `counts`
derivados del listado ya cargado, así los pills se actualizan al instante).
Dos shells presentan exactamente el mismo panel:

- `CallApplicantsModal` (`<dialog>` nativo): «Convocatorias e Invitaciones».
- `CallApplicantsSheet` (`SideSheet` apilado): pestaña «Convocatoria» de
  `ActivityDetail`, abierto con `hooks/useCallApplicantsSheet.tsx` (mismo
  patrón que `useInviteLaborantesSheet` de `activities`, con «Volver» en la
  cabecera).

`hooks/useCloseCall.ts` concentra el cierre explícito (confirmación previa,
estado «Cerrando…», manejo del `409` con refresh) y lo comparten
`CoordinadorInvitations` y `ActivityDetail`.

## Contrato real: `GET /application-call/available`

El backend devuelve `AvailableCallResponse`: la convocatoria y la respuesta del
laborante, **sin** `counts` ni `activity_summary`.

```jsonc
[
  {
    "id_call": 12,
    "activity_id": "abc123…",            // string de Google Calendar
    "call_status": "abierta",
    "call_created_at": "2026-10-26T12:00:00Z",
    "degree_ids": [21, 28],              // vacío = todas las carreras
    "my_status": "aceptada"              // null si aún no respondió
  }
]
```

El endpoint ya filtra por perfil (convocatoria abierta, actividad no cancelada
ni finalizada, carrera habilitada y perfil de laborante aprobado).

Como la vista necesita título, fecha y ubicación, `listAvailable` hace además
`GET /activities/` (vía `requestActivityList`, con dedup compartido y abort por
consumidor; ver `activities/README.md`, sección «Dedup y abort de
`GET /activities/`») y cruza ambos listados por `activity_id` para componer
`activitySummary` en el dominio. Si una actividad no aparece en ese listado, se
usa un resumen mínimo para no ocultar la convocatoria. El 403 se deja tal como
lo entrega el backend (perfil no aprobado o rol incorrecto).

## Respuestas del laborante: `localStorage`

`/available` ya trae `my_status`, así que el backend es la fuente principal.
Cada respuesta se sigue persistiendo en
`localStorage["vct.application-calls.responses"]`
(`idCall → estado`, ver `lib/call-responses.storage.ts`) como respaldo
(offline) y se fusiona con `myApplicationStatus`: si el campo viene presente
**manda el backend, incluso en `null`** (= «sin postular»); el `localStorage`
solo se usa cuando la capa de datos no trae el campo.

> **Nunca** re-enviar el `POST .../applications` automáticamente solo para
> "verificar" el estado: el backend usa `responded_at` para el orden de
> llegada y re-postular borra la posición en la lista de espera.

## Modo mock

Con `NEXT_PUBLIC_USE_MOCK_API=true` todo el módulo corre contra
`application-calls.mock.ts` (semillas ligadas a `activities.mock.ts`, grados
de `MOCK_DEGREES`, estados de respuesta variados, `409` en duplicado).
El mock replica la semántica de aprobar (`aceptada → seleccionada` sin cerrar)
y de `closeCall` (aceptadas restantes a `en_espera`, seleccionadas intactas).

### Semillas de convocatorias

| id_call | Actividad | Estado | `my_status` | Observa |
|---|---|---|---|---|
| 1 | `mock-1` (hoy 10:00) | abierta | `null` | Se oculta en la vista laborante al terminar la actividad |
| 2 | `mock-2` (mañana) | abierta | `aceptada` | Actividad **asignada** al laborante → no aparece como «por postular». 14 postulados (12 aceptadas, 2 rechazadas) y 14 asistentes en `mock-2` → lista larga en el modal del coordinador y paginación en la pestaña «Asistentes» de `ActivityDetail` |
| 3 | `mock-3` (+2 d) | cerrada | `seleccionada` | Promoción desde `en_espera` en la UI coordinador |
| 4 | `mock-4` (+4 d) | cerrada | `rechazada` | — |
| 5 | `mock-5` (+6 d) | cerrada | `en_espera` | — |
| 6 | `mock-7` (mañana) | abierta | `null` | Laborante: «Solicitar unirse» (Pendientes) |
| 7 | `mock-13` (+3 d) | abierta | `aceptada` | Laborante: badge «Postulada» (Postuladas) |
| 8 | `mock-14` (+5 d) | abierta | `rechazada` | Laborante: reapostular (Pendientes) |
| 9 | `mock-15` (+7 d) | abierta | `en_espera` | Laborante: badge «En espera» (Postuladas). No canónico a propósito: en el backend real `en_espera` aparece recién tras el cierre; la semilla lo usa para observar el badge con la convocatoria aún abierta |

Las convocatorias 6–9 existen para que la sección «Convocatorias abiertas»
del `/convocatorias` laborante tenga **un badge de cada tipo** a cualquier
hora: se ligan a actividades **futuras y no asignadas** (`mock-7`, `mock-13`,
`mock-14`, `mock-15`), que superan los filtros de `LaboranteInvitations`
(`call_status === "abierta"`, actividad sin terminar y sin asignar). Cada una
tiene postulantes en `applicantsStore` para que el modal de gestión del
coordinador y `recalcCounts` mantengan coherentes los `counts`.

`mock-16` es una actividad futura **sin convocatoria**: queda libre para
probar el flujo «Abrir convocatoria» del coordinador (y su `409` cuando la
actividad ya tiene una).

Simulación de `403` (perfil no aprobado): guardar en consola

```js
localStorage.setItem("vct.mock.calls.force-403", "true")  // activar
localStorage.removeItem("vct.mock.calls.force-403")       // desactivar
```

## Dependencias

`application-calls` puede importar de `activities` y `academics`; jamás al
revés. La UI (calendario, `/convocatorias`) consume este módulo, no sus DTOs.
