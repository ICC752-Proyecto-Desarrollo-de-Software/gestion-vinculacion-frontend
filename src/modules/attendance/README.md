# Módulo `attendance` — Registro de asistencia

Formulario para que un coordinador registre la asistencia de los laborantes
asignados a una actividad, consulte las horas trabajadas y guarde los cambios
en un solo `PATCH` por lote.

## Rutas y acceso

- Acceso desde el detalle de una actividad: botón **Registrar asistencia** en
  la pestaña «Asistentes» (solo para coordinadores). El contenido va embebido
  en esa misma sección, **sin abrir un segundo modal**.
- La ruta del detalle está protegida por el `RoleGuard` del route group
  `(coordinador)`.

## Contrato del backend

```http
GET   /api/activities/{activity_id}/attendance
PATCH /api/activities/{activity_id}/attendance
Authorization: Bearer <Firebase ID token>
Rol: coordinador
```

- `GET` devuelve `ActivityAttendanceListResponse`: `id_activity`,
  `total_assigned`, `total_attended`, `activity_duration_hours`, `staff` e
  `items` (alias). El dominio usa `staff` como fuente principal y `items` como
  fallback.
- `PATCH` recibe `{ "items": [{ "id_staff": 12, "attended": true }] }` y
  devuelve totales y filas.
- `attended`: `null` = pendiente, `true` = asistió, `false` = no asistió.
- Las horas las calcula el backend con la duración de la actividad. En el MVP
  son de solo lectura.

Los DTOs viven en `api/attendance.dto.ts` y **no** se importan desde
componentes. La conversión está en `api/attendance.mapper.ts`.

## Arquitectura

```text
src/modules/attendance/
├── api/                 HTTP real, DTOs, mapper, mock y selector USE_MOCK
├── components/          AttendanceForm (cuerpo + acciones, hoja apilada),
│                        AttendanceRow y AttendanceStatusControl
├── hooks/               useAttendance (carga + guardado) y useAttendanceForm
│                        (borrador, totales y guardado del formulario)
├── lib/                 Helpers puros y feature flags
└── types/               Tipos de dominio
```

- `api/index.ts` decide entre `attendanceHttpApi` y el mock según
  `NEXT_PUBLIC_USE_MOCK_API`.
- `components/AttendanceForm/` expone las piezas (`AttendanceFormBody` +
  `AttendanceFormActions`) que compone `AttendanceSheet` (hoja apilada sobre
  el detalle de `activities`); la lógica vive en `hooks/useAttendanceForm.ts`
  (borrador, guardado y confirmación de cierre). `AttendanceSheet` cierra la
  hoja tras guardar y confirma si hay cambios sin guardar antes de cerrarla
  por Escape/backdrop/«Cancelar».
- En la hoja el formulario va con las filas apiladas (`AttendanceRow stacked`)
  y sin cabecera de columnas: dentro del side sheet (560px) no entra el grid de
  tres columnas.
- El detalle no consulta la asistencia de cada actividad: solo la carga
  `useEmbeddedAttendance` para la lista y los chips (evita N+1); al guardar,
  la hoja le avisa vía `onSaved` para refrescarlos.
- Al guardar se envía un único `PATCH` con las filas modificadas. Si la
  respuesta trae `staff: []`, `lib/attendance.ts` aplica los cambios localmente
  para no perder las filas.

## Feature flags

En `lib/capabilities.ts`:

| Flag | Mejora | Estado |
|---|---|---|
| `ATTENDANCE_OBSERVATIONS_ENABLED` | BE-01: observaciones por laborante | `false` |
| `ATTENDANCE_EDITABLE_HOURS_ENABLED` | BE-02: horas editables | `false` |

Activarlas solo cuando el backend exponga el campo correspondiente. El MVP no
simula persistencia: si el flag está en `false`, el campo no se muestra ni se
envía.

## Modo mock

Con `NEXT_PUBLIC_USE_MOCK_API=true` el módulo usa `api/attendance.mock.ts`:

- `mock-1`: 1 fila derivada de `attendees`.
- `mock-2`: 13 filas con estados variados; conserva más de 10 para paginar.
- `mock-6/8/9/11`: incluyen a la sesión; confirmada, confirmada, ausente y pendiente respectivamente.
- `mock-7`: sin laborantes asignados (estado vacío).
- El resto: tantas filas como emails tenga `attendees` en la actividad.
- Actividades creadas: filas derivadas exclusivamente de sus `attendees` filtrados.

Errores forzables desde la consola:

```js
localStorage.setItem("vct.mock.attendance.force-403", "true");
localStorage.setItem("vct.mock.attendance.force-404", "true");
localStorage.setItem("vct.mock.attendance.force-500", "true");
```

Quitar la clave (o ponerla en `"false"`) desactiva el error.

## Verificación

```bash
npm run lint
npm run typecheck
npm run build
```

No hay runner de tests en el repositorio. La verificación funcional es manual:

1. Abrir el detalle de una actividad como coordinador y entrar en la pestaña
   «Asistentes».
2. Desplegar «Registrar asistencia» en una actividad con laborantes (sin
   segundo modal) y verificar que la lista queda oculta mientras esté abierto.
3. Marcar asistencia, guardar y confirmar que los totales cambian.
4. Plegar y reabrir: los cambios persisten (mock en memoria o backend real).
5. Probar una actividad sin laborantes (`mock-7`) y una cancelada.
6. Probar los errores forzados y el descarte con cambios sin guardar (Cancelar,
   cambio de pestaña y edición de la actividad).
