# Módulo `activities` (Actividades)

Dominio de actividades de vinculación. Expone la API, los hooks y los
componentes que consumen el calendario y el detalle lateral.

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
- `hooks/useActivityHistory.ts` — historial del laborante (RF-19): cruza
  `my-activities` con el listado y devuelve horas/honorarios por actividad.
- `hooks/useActivityTimeline.ts` — actividades del coordinador por rango para
  `/linea-tiempo`; usa `GET /activities/` (nunca `my-activities`, que responde
  `403` a un coordinador) y se suscribe a `vct:activities:changed`.
- `lib/events.ts` — evento `vct:activities:changed`. Todas las instancias de
  `useActivities` se suscriben y vuelven a consultar el listado, de modo que
  editar/eliminar en una vista se refleja en calendario y detalle sin
  recargar la página.

## Dedup y abort de `GET /activities/` (protección de carga)

Cada `GET /activities/` dispara en el backend la sincronización con Google
Calendar, así que una ráfaga de peticiones idénticas lo satura (síntoma
observado: fallos al cambiar rápido de secciones). Antes cada consumidor
disparaba la suya:

- `/convocatorias` (laborante) hacía **3 a la vez**: `useMyInvitations`
  (cruce en `listActivityDetails`), `useApplicationCalls` (cruce en
  `listActivitySummaries`) y `useActivities`.
- El evento `vct:activities:changed` re-lanzaba **N** (una por instancia
  montada de `useActivities`: calendario, dashboards, asistencia, invitaciones).
- Cambiar rápido de secciones dejaba peticiones huérfanas en vuelo, sin
  cancelarlas.

`requestActivityList()` (`api/activities.api.ts`) centraliza el listado crudo
(`ActivityListDTO`) y lo pasa por `dedupe()` (`src/lib/api/inflight.ts`): si la
misma key (uid + `time_min`/`time_max`) ya está en vuelo, los consumidores se
unen a esa promesa en vez de abrir otra petición. La key se borra al asentarse
→ **dedup de peticiones concurrentes, no caché**: la siguiente consulta siempre
refresca. `GET /application-call/my-activities` usa el mismo mecanismo.

Los cruces de `invitations` y `application-calls` entran por
`requestActivityList`, de modo que en `/convocatorias` los tres consumidores
comparten **una sola** petición.

### Abort al desmontar (refcount por consumidor)

`dedupe()` acepta un `AbortSignal` por consumidor (el de cada hook, que se
dispara en el cleanup del `useEffect`). La petición real solo se cancela cuando
**todos** los consumidores la abandonan (refcount en 0), de modo que:

- desmontar una sección cancela su petición **sin romper** a las demás que
  comparten la misma promesa;
- un consumidor sin `signal` mantiene viva la petición (no puede cancelar);
- al cancelarse el último se aborta el `fetch` y se retira la key de inmediato,
  para que nadie más se una a una petición ya cancelada;
- un consumidor que llega ya cancelado se rechaza al instante (`AbortError`),
  sin unirse ni disparar nada.

Los hooks `useActivities`, `useMyInvitations`, `useApplicationCalls`,
`useActivityHistory` y `useActivityTimeline` crean un `AbortController` por
consulta, cancelan la anterior, ignoran los `AbortError` en el `catch` (no son
fallos) y abortan en el cleanup del efecto.

## Componentes compartidos

- `components/ActivityTimelineList/` — listado base de tarjetas (filtros de
  nombre, rango, tipo y orden + resumen + grilla) usado por **dos** vistas:
  - `/historial` → `ActivityHistory` (contenedor): aporta `withAttendance`
    (horas, honorarios y confirmación de asistencia del laborante).
  - `/linea-tiempo` → `LineaTiempoView` (contenedor): aporta `withStatus`
    (chip y filtro de estado: pasada / en curso / futura) y el rango por año.
  El rango `from`/`to` lo controla el contenedor: es a la vez el filtro
  visible y la ventana que se pide al backend. Con orden por fecha la lista
  se agrupa por mes y lleva un separador («Septiembre 2026»).

## Edición y eliminación

- **Formulario** (`ActivityFormModal`): con la prop `activity` entra en modo
  edición (un solo paso, sin invitaciones ni convocatoria, sin selector de
  color). El botón final es «Guardar cambios». El envío queda bloqueado con
  `useRef` + estado `submitting` desde el primer clic para evitar `POST`/`PATCH`
  duplicados; el botón muestra «Guardando…».
- **Detalle** (`ActivityDetail`): el coordinador ve iconos de editar y
  eliminar en la **cabecera del side sheet** (junto al ×, portalados desde la
  ficha vía `useModalHeaderSlot`), según el periodo. **Editar y registrar
  asistencia abren hojas apiladas sin título** (`useActivityEditSheet` →
  `ActivityEditSheet` y `useAttendanceSheet` → `AttendanceSheet`, con
  «Volver»), al igual que invitar, ver postulantes o ver un perfil: el body
  del detalle no cambia. La hoja de edición compone el `ActivityForm` (con su
  «Cancelar») y se cierra tras guardar; la de asistencia guarda el borrador en
  `useAttendanceForm` y confirma antes de descartarlo (Escape/backdrop/«Cancelar»).
  Al cambiar de actividad o desmontar el detalle, ambas hojas se cierran
  (sus props quedaron congeladas en el `push`). Eliminar pide confirmación,
  cierra el side sheet y refresca los listados; si falla, el mensaje queda en
  `actionError` y se pinta en el contenedor de pestañas (**visible desde
  cualquier pestaña**). El tag de estado por asistente solo se pinta cuando
  la asistencia ya cargó (evita el «Pendiente» falso para el laborante, que
  no consulta ese endpoint).

  **Ver el perfil de un laborante sí apila una segunda hoja**: si el
  asistente tiene perfil aprobado, su nombre es un botón (`onNameClick`) que
  llama a `useStaffProfileSheet` → `SheetStackProvider.push` con el
  `LaboranteSheet`. El sheet de la actividad **no se desmonta**: la hoja nueva
  aparece primero a su izquierda, ya con el hueco `--sheet-stack-gap` entre
  ambas, y a los 250ms las dos se mueven a la derecha (250ms) en bloque,
  quedando la de la actividad con un canto de 8px visible en el borde
  derecho.
  Su backdrop sigue atenuando la página (el de la apilada va transparente,
  para que la hoja de abajo no se vea oscurecida). Vuelve a su sitio al
  cerrar la hoja superior con «← Volver»/Escape/backdrop.
  Asistentes sin perfil no son clickeables. Ver `components/ui/SheetStack/`.

  El componente es un orquestador: la lógica vive en hooks
  (`useActivityEdit`, `useActivityDelete`, `useCallForm`,
  `useEmbeddedAttendance`, `useAttendeesPagination`, `useStaffProfiles`) y el
  JSX por bloques en `ActivityHeaderActions`, `ConvocatoriaTab` y
  `attendees/` (`AttendanceToolbar`, `AttendeesList`,
  `PendingInvitationsList`, `Pagination`).

  En la pestaña «Convocatoria», cuando la actividad ya tiene convocatoria,
  `ConvocatoriaTab` suma a `CallDetailActions` los botones «Gestionar
  postulantes»/«Ver postulantes» (abre `CallApplicantsSheet` apilada sobre
  el detalle vía `useCallApplicantsSheet`, con el mismo contenido que el
  modal de «Convocatorias e Invitaciones») y «Cerrar convocatoria» (solo si
  está abierta, con confirmación vía `useCloseCall`). El estado del cierre
  vive en el orquestador porque el tab se desmonta al cambiar de pestaña,
  igual que `useCallForm`.

  En la pestaña «Asistentes», entre el botón «Invitar laborantes» y la lista
  de asistentes, el coordinador ve a los laborantes con invitación directa en
  estado `pendiente` (`PendingInvitationsList`, alimentada por
  `useActivityInvitations`). Así sabe a quiénes no volver a invitar; la lista
  se refresca al cerrar el sheet de invitación tras un envío exitoso. La lista
  de «Aceptados» (con su encabezado y contador) fusiona `activity.attendees`
  con las invitaciones `aceptada`
  (así también aparecen quienes quedaron asignados al aceptar) y esa misma
  unión es la que se excluye en el selector de invitación
  (`excludeEmails`). Las invitaciones `pendiente` van aparte como
  `disabledEmails`: también se excluyen del dropdown y aparecen en la
  sección «Invitados» con tag «Pendiente» (solo lectura, sin opción de
  quitar), de modo que no se reinvitan pero el coordinador las ve al volver
  a abrir el sheet. Las `rechazada` sí se ofrecen
  (el backend reenvía la invitación).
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
