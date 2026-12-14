# Módulo `invitations` (Invitaciones directas)

Contrato de datos y acceso a `/application-call/invitations/` del backend
(`gestion-vinculacion-backend`, `app/modules/application_call/routers/invitation_router.py`).

## Endpoints usados (reales)

| Método | Ruta | Rol | Uso |
|---|---|---|---|
| `POST` | `/application-call/invitations/` | coordinador | Crea o reenvía invitaciones (`{ activity_id, staff_ids }`). `400` sin laborantes, `404` actividad/laborante inexistente, `403` perfil no aprobado, `409` actividad no disponible / ya asignado / ya aceptó. |
| `GET` | `/application-call/invitations/me` | laborante | Invitaciones del autenticado (`pendiente`/`aceptada`/`rechazada`). El frontend cruza `GET /activities/` para título y ubicación (el DTO no los trae); el cruce va por `requestActivityList` con dedup compartido y abort por consumidor (ver `activities/README.md`, sección «Dedup y abort de `GET /activities/`»). |
| `GET` | `/application-call/invitations/activity/{activity_id}` | coordinador | Invitaciones de una actividad (lista de la vista coordinador). `404` si la actividad no existe. |
| `PATCH` | `/application-call/invitations/{invitation_id}` | laborante | Responde `{ status: "aceptada" \| "rechazada" }`. Aceptar crea/reactiva la participación (`ActivityStaff`). `404` inexistente, `403` ajena, `409` ya respondida o actividad no disponible (programada y sin terminar). |

`activity_id` es el **string** de Google Calendar (`activities.id_activity`),
mismo patrón que convocatorias: el calendario hace
`String(created.id)` tras `createActivity`.

En `POST /invitations/` el frontend deja pasar el `detail` del backend (no lo
pisa con mensajes genéricos por status). Si el `detail` menciona a un
laborante por id (`laborante con id N`), la capa HTTP lo reemplaza por su
nombre y correo consultando `GET /student-staff` (mejor esfuerzo; si la
consulta falla se conserva el mensaje original).

## Flujo en la UI

1. **Creación** — `calendario/page.tsx`, tras crear la actividad y solo si el
   usuario marcó laborantes en el paso «Invitar laborantes» del
   `ActivityForm` (`staffIds` viajan en `onSubmit`). Si falla, la actividad NO
   se revoca: aviso parcial tipo «Actividad creada, no se pudieron enviar las
   invitaciones».
2. **Revisión (coordinador)** — `/convocatorias`, sección «Invitaciones
   directas a laborantes»: selector de actividad + `useActivityInvitations`.
   Además, la pestaña «Asistentes» del detalle de actividad muestra una lista
   aparte con las invitaciones en estado `pendiente` (entre el botón de invitar
   y los asistentes), y la refresca al enviar nuevas invitaciones desde el
   sheet apilado. Las invitaciones `aceptada` se integran a la lista de
   asistentes y se excluyen del selector de invitación (ya están asignadas).
3. **Respuesta (laborante)** — `/convocatorias`, sección «Invitaciones
   recibidas» (`useMyInvitations`): aceptar/rechazar optimista con
   rever si el backend falla.

La selección de invitados vive en `ActivityForm` (no en `InviteLaborantes`):
el paso se desmonta al navegar y el estado se perdería.

## Modo mock

Con `NEXT_PUBLIC_USE_MOCK_API=true` todo corre contra `invitations.mock.ts`
(semillas sobre `activities.mock.ts` vía `getMockActivity`).

### Ver la vista laborante

La sesión mock actual es **coordinadora**. Para probar la vista laborante en
`.env`:

```env
NEXT_PUBLIC_MOCK_USER_ROLE=laborante
NEXT_PUBLIC_MOCK_USER_EMAIL=camila.rojas@ufromail.cl
```

El email **debe ser el de un perfil sembrado** (`camila.rojas@ufromail.cl` =
staff 1, el laborante de sesión de todos los mocks). Cualquier otro
(`j.quidel04@…`, `ana.perez@…`) no existe en `staffStore` → `sin_perfil` →
`AuthGuard` redirige a `/paso-1` (onboarding) y no se llega al dashboard.
Reinicia el dev server tras cambiar `.env`.

### Semillas de invitaciones

| Actividad | Fecha | staff 1 (sesión) | Otras |
|---|---|---|---|
| `mock-3` (2 días) | futura | `pendiente` | — |
| `mock-12` (3 días, **cancelada**) | futura | `pendiente` → responder da `409` | — |
| `mock-5` (6 días) | futura | `aceptada` (asignada) | — |
| `mock-7` (mañana) | futura | `rechazada` | — |
| `mock-4` (4 días) | futura | — | staff 4 `pendiente`, staff 2 `aceptada`, staff 3 `rechazada` (los 3 estados para el selector coordinador) |

Invariantes respetados: staff 1 nunca tiene invitación en una actividad ya
asignada, y su `aceptada` (`mock-5`) sí está en `assignedActivityIds`.

En `mock-4`, el detalle de la actividad ejercita las vistas nuevas: staff 4
(Ignacio Pérez) aparece en «Invitaciones pendientes» y staff 2 (Diego Muñoz,
`aceptada`) se suma a «Aceptados» aunque no esté en `mock-4.attendees`. El
catálogo del mock espeja los perfiles de `student-staff.mock` (incluidos los
ids 20-35 del selector) para crear invitaciones desde la UI y resolver
nombre/correo en los errores.

### Estados de actividades relacionados (en `activities.mock.ts`)

| Semilla | Estado | Observa |
|---|---|---|
| `mock-10` | relativa a `now` (−30 min → +90 min) | lista «En curso» a cualquier hora |
| `mock-11` | pasada, `attended: null` | Historial «pendiente de confirmación» |
| `mock-9` | `finalizada` | listados con estado `finalizada` |
| `mock-12` | `cancelada` | baja lógica + `409` al responder su invitación |

### Simulación de errores

Patrón de `application-calls`, vía consola:

```js
localStorage.setItem("vct.mock.invitations.force-403", "true")  // 403 en create/list/respond
localStorage.setItem("vct.mock.invitations.force-409", "true")  // 409 en create/list/respond
localStorage.removeItem("vct.mock.invitations.force-403")       // desactivar
localStorage.removeItem("vct.mock.invitations.force-409")
```

Cubren los notices de la sección, el aviso parcial del calendario y el error
por tarjeta de «Invitaciones recibidas».

## Dependencias

`invitations` importa de `activities` (tipos, `lib/date`, `activities.mock`),
de `student-staff/api` (solo para resolver nombre/correo en mensajes de error)
y de `lib/api`; `activities` solo importa el tipo `InvitedTarget` de aquí
(contrato del paso «Invitar laborantes»), nunca datos. La UI
(`/convocatorias`, `calendario/page.tsx`) consume este módulo, no sus DTOs.
