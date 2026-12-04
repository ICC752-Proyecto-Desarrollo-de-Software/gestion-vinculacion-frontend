# Módulo `activities` (Actividades)

Dominio de actividades de vinculación. Expone la API, los hooks y los
componentes que consumen el calendario, el detalle lateral y `/actividades`.

## Endpoints usados (reales)

| Método | Ruta | Rol | Uso |
|---|---|---|---|
| `GET` | `/activities/` | ambos | Listado por rango (`time_min`/`time_max`). El mapper descarta las `cancelada` (baja lógica). |
| `GET` | `/activities/{id_activity}` | ambos | Detalle de una actividad. `404` si no existe. |
| `POST` | `/activities/` | coordinador | Crear actividad. Admite convocatoria e invitaciones en pasos posteriores. |
| `PATCH` | `/activities/{id_activity}` | coordinador | Actualización parcial (`ActivityUpdate`): título, descripción, ubicación, fechas, tipo, pago y asistentes. |
| `DELETE` | `/activities/{id_activity}` | coordinador | Cancelación lógica: quita el evento de Google Calendar y notifica a los laborantes. No hay restauración. |
| `GET` | `/application-call/my-activities` | laborante | Actividades asignadas al laborante autenticado. |

`ActivityUpdate` **no acepta `color`**. Por eso el formulario de edición oculta
el selector de color y el mapper `toUpdateDto` no lo envía.

## API y hooks

- `api/activities.types.ts` — contrato `ActivitiesApi`, incluido `update` y
  `remove`.
- `api/activities.api.ts` — implementación HTTP (`request`).
- `api/activities.mock.ts` — implementación simulada sobre las semillas
  `mock-1`…`mock-16`; `update` reemplaza los campos y `remove` marca
  `activity_status: "cancelada"`.
- `hooks/useActivities.ts` — listado, `createActivity`, `updateActivity`,
  `removeActivity` y `refresh`. Las mutaciones actualizan el estado local y
  emiten `notifyActivitiesChanged()`.
- `hooks/useActivity.ts` — detalle individual para el side sheet.
- `lib/events.ts` — evento `vct:activities:changed`. Todas las instancias de
  `useActivities` se suscriben y vuelven a consultar el listado, de modo que
  editar/eliminar en una vista se refleja en calendario y `/actividades` sin
  recargar la página.

## Dedup de `GET /activities/` (protección de carga)

Cada `GET /activities/` dispara en el backend la sincronización con Google
Calendar, así que una ráfaga de peticiones idénticas lo satura (síntoma
observado: fallos al cambiar rápido de secciones). Antes cada consumidor
disparaba la suya:

- `/convocatorias` (laborante) hacía **3 a la vez**: `useMyInvitations`
  (cruce en `listActivityDetails`), `useApplicationCalls` (cruce en
  `listActivitySummaries`) y `useActivities`.
- El evento `vct:activities:changed` re-lanzaba **N** (una por instancia
  montada de `useActivities`: calendario, dashboards, asistencia, invitaciones).

`requestActivityList()` (`api/activities.api.ts`) centraliza el listado crudo
(`ActivityListDTO`) y lo pasa por `dedupe()` (`src/lib/api/inflight.ts`): si la
misma key (uid + `time_min`/`time_max`) ya está en vuelo, los consumidores se
unen a esa promesa en vez de abrir otra petición. La key se borra al asentarse
→ **dedup de peticiones concurrentes, no caché**: la siguiente consulta siempre
refresca. `GET /application-call/my-activities` usa el mismo mecanismo.

Los cruces de `invitations` y `application-calls` entran por
`requestActivityList`, de modo que en `/convocatorias` los tres consumidores
comparten **una sola** petición.

> **TODO(abort)**: el dedup evita duplicados mientras la petición está en
> vuelo, pero desmontar una sección no cancela la suya. Pendiente refcount +
> `AbortSignal` por consumidor en `dedupe()` (ver `src/lib/api/inflight.ts`).

## Edición y eliminación

- **Formulario** (`ActivityFormModal`): con la prop `activity` entra en modo
  edición (un solo paso, sin invitaciones ni convocatoria, sin selector de
  color). El botón final es «Guardar cambios». El envío queda bloqueado con
  `useRef` + estado `submitting` desde el primer clic para evitar `POST`/`PATCH`
  duplicados; el botón muestra «Guardando…».
- **Detalle** (`ActivityDetail`): el coordinador ve «Editar actividad» y
  «Eliminar actividad» según el periodo. Eliminar pide confirmación, cierra el
  side sheet y refresca los listados.
- **Listado de asistencia** (`AttendancePanel`, ruta `/actividades`): cada card
  agrega «Editar» y «Eliminar» junto a «Registrar asistencia», respetando las
  mismas capacidades.
- **Capacidades por periodo** (`lib/capabilities.ts`): las actividades futuras
  se pueden editar y eliminar; las que están en curso se pueden editar pero no
  eliminar; las pasadas (incluidas las `finalizada`) no se editan ni eliminan.
  El periodo se deriva de las fechas, no solo de `status`.
- Los errores (`403`, `404`, `409`, `422`) se muestran sin cerrar el modal ni
  perder lo ingresado.

## Modo mock

Con `NEXT_PUBLIC_USE_MOCK_API=true`, `activities.mock.ts` cubre listado,
detalle, creación, actualización y eliminación. Las fechas semilla son
relativas al momento de carga y la latencia simulada permite reproducir el
doble clic en «Guardar».

## Dependencias

`activities` puede importar `auth` y es importado por `application-calls`,
`calendar` y `attendance`; la dirección es siempre hacia `activities`, nunca al
revés.
