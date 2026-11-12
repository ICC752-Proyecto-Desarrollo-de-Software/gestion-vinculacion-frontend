# Módulo `attendance` — Registro de asistencia

Panel y modal para que un coordinador registre la asistencia de los laborantes
asignados a una actividad, consulte las horas trabajadas y guarde los cambios en
un solo `PATCH` por lote.

## Rutas y acceso

- Panel: `/actividades` (`src/app/(dashboard)/(coordinador)/actividades/page.tsx`).
  Por ahora no tiene una entrada propia en el sidebar.
- Acceso desde el detalle de una actividad: botón **Registrar asistencia** en
  “Acciones de coordinación” (cierra el side sheet antes de abrir el modal).
- La ruta está protegida por el `RoleGuard` del route group `(coordinador)`.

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
├── components/          Panel, modal, fila y control de estado
├── hooks/               useAttendance (carga + guardado)
├── lib/                 Helpers puros y feature flags
├── providers/           Estado global del modal
└── types/               Tipos de dominio
```

- `api/index.ts` decide entre `attendanceHttpApi` y el mock según
  `NEXT_PUBLIC_USE_MOCK_API`.
- `providers/attendance-provider.tsx` se registra en el layout del dashboard y
  monta una sola instancia del modal.
- El panel no consulta la asistencia de cada actividad: solo la carga el modal
  al abrirse (evita N+1).
- Al guardar se envía un único `PATCH` con las filas modificadas. Si la
  respuesta trae `staff: []`, `lib/attendance.ts` aplica los cambios localmente
  para no perder las filas.

## Feature flags

En `lib/capabilities.ts`:

| Flag | Mejora | Estado |
|---|---|---|
| `ATTENDANCE_OBSERVATIONS_ENABLED` | BE-01: observaciones por laborante | `false` |
| `ATTENDANCE_EDITABLE_HOURS_ENABLED` | BE-02: horas editables | `false` |
| `ATTENDANCE_SUMMARY_ENABLED` | BE-03: métricas en el panel | `false` |

Activarlas solo cuando el backend exponga el campo correspondiente. El MVP no
simula persistencia: si el flag está en `false`, el campo no se muestra ni se
envía.

## Modo mock

Con `NEXT_PUBLIC_USE_MOCK_API=true` el módulo usa `api/attendance.mock.ts`:

- `mock-1`, `mock-6`: 3 laborantes con estados variados.
- `mock-2`: 4 laborantes.
- `mock-7`: sin laborantes (estado vacío).
- Actividades creadas en la sesión: 3 laborantes por defecto.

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

1. Abrir el detalle de una actividad como coordinador.
2. Abrir el modal desde una actividad con laborantes.
3. Marcar asistencia, guardar y confirmar que los totales cambian.
4. Cerrar y reabrir: los cambios persisten (mock en memoria o backend real).
5. Probar una actividad sin laborantes (`mock-7`) y una cancelada.
6. Probar los errores forzados y el cierre con cambios sin guardar.
