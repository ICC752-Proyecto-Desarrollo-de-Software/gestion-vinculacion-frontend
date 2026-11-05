# Gestión de Vinculación — Frontend

Frontend del sistema de gestión de vinculación temprana de la Universidad de La Frontera.

Incluye:
- flujo de autenticación con Firebase
- onboarding de 3 pasos para estudiantes/laborantes
- dashboard por rol
- calendario de actividades sincronizado con un backend FastAPI
- convocatorias (`application-calls`) para coordinadores y laborantes
- estructura modular por dominio (`auth`, `student-staff`, `activities`, `application-calls`, `calendar`, `academics`, `invitations`, `dashboard`)

## Stack

- Next.js 16
- React 19
- TypeScript
- CSS Modules
- Firebase Authentication
- Backend FastAPI

## Requisitos

- Node.js 20+
- npm
- proyecto Firebase configurado
- backend corriendo en la URL indicada por `NEXT_PUBLIC_API_URL`

## Configuración inicial

1. Crear un archivo `.env.local` en la raíz del proyecto.
2. Completar las variables de entorno.
3. Instalar dependencias.
4. Ejecutar la app en modo desarrollo.

```bash
cp .env.local.example .env.local
npm install
npm run dev
```

Si no existe `.env.local.example`, usa este ejemplo mínimo:

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
NEXT_PUBLIC_USE_MOCK_API=false
NEXT_PUBLIC_FIREBASE_API_KEY=tu_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=tu_auth_domain
NEXT_PUBLIC_FIREBASE_PROJECT_ID=tu_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=tu_storage_bucket
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=tu_messaging_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=tu_app_id
```

## Variables de entorno

| Variable | Descripción |
|---|---|
| `NEXT_PUBLIC_API_URL` | URL base del backend, por ejemplo `http://127.0.0.1:8000` |
| `NEXT_PUBLIC_USE_MOCK_API` | `"true"` para usar mocks en desarrollo; si se usa en producción, la app falla al arrancar |
| `NEXT_PUBLIC_FIREBASE_*` | Configuración del proyecto Firebase |

## Convención de llamadas al backend

El cliente HTTP centraliza todas las peticiones en `src/lib/api/http.ts`.

La URL final se construye así:

```ts
API_BASE_URL + API_PREFIX + path
```

con:

- `API_BASE_URL`: valor de `NEXT_PUBLIC_API_URL`
- `API_PREFIX = "/api"`

Por eso, en el código frontend se usan rutas relativas al backend sin incluir `/api`:

```ts
request("/auth/verify", { user })
request("/student-staff/profile", { user, method: "POST", body: profile })
request("/activities/", { user })
```

Esto termina llamando a:

- `GET /api/auth/verify`
- `POST /api/student-staff/profile`
- `GET /api/activities/`

Importante: `GET /health` no forma parte del patrón de este proyecto, porque el cliente ya agrega el prefijo `/api` por defecto. Si el backend expone `/health`, se debe consumir fuera del helper `request()` o ajustando el cliente para ese caso específico.

## Endpoints gestionados por el frontend

### Autenticación

| Método | Ruta del cliente | Ruta backend final | Uso |
|---|---|---|---|
| `GET` | `/auth/verify` | `/api/auth/verify` | validar Firebase ID token y devolver sesión |

### Laborantes

| Método | Ruta del cliente | Ruta backend final | Uso |
|---|---|---|---|
| `GET` | `/student-staff/me` | `/api/student-staff/me` | estado del laborante (`sin_perfil`, `pendiente`, …) |
| `POST` | `/student-staff/profile` | `/api/student-staff/profile` | registrar el perfil del laborante |
| `GET` | `/student-staff?status=…` | `/api/student-staff?status=…` | listar laborantes, filtrable por estado (coordinador) |
| `PATCH` | `/student-staff/{staffId}/status` | `/api/student-staff/{staffId}/status` | aprobar/rechazar un perfil (coordinador) |
| `GET` | `/student-staff/availability?year&semester` | `/api/student-staff/availability?year&semester` | horario académico + comentario del periodo (laborante) |
| `POST` | `/student-staff/availability/upload` | `/api/student-staff/availability/upload` | subir planilla `.xlsx`/`.xls` (multipart) |
| `PATCH` | `/student-staff/availability/comment?year&semester` | `/api/student-staff/availability/comment?year&semester` | crear/editar el comentario del horario (`{ schedule_comments }`, máx. 500) |
| `DELETE` | `/student-staff/availability/comment?year&semester` | `/api/student-staff/availability/comment?year&semester` | eliminar el comentario (lo deja en `null`) |

> `PATCH`/`DELETE …/availability/comment` exigen que ya exista un horario
> para el periodo: sin planilla cargada responden `404` (el dashboard muestra
> el aviso para subirla en vez del card de comentario).

### Catálogo académico

| Método | Ruta del cliente | Ruta backend final | Uso |
|---|---|---|---|
| `GET` | `/academic/faculties` | `/api/academic/faculties` | listar facultades (select del paso 2) |
| `GET` | `/academic/degrees` | `/api/academic/degrees` | listar carreras (select del paso 2) |

### Actividades

| Método | Ruta del cliente | Ruta backend final | Uso |
|---|---|---|---|
| `GET` | `/activities/` | `/api/activities/` | listar actividades (`{ items, total_count }`) |
| `POST` | `/activities/` | `/api/activities/` | crear actividad (requiere rol coordinador) |
| `DELETE` | `/activities/{id_activity}` | `/api/activities/{id_activity}` | cancelación lógica (rol coordinador) |

### Convocatorias

| Método | Ruta del cliente | Ruta backend final | Uso |
|---|---|---|---|
| `GET` | `/application-call/` | `/api/application-call/` | listar convocatorias con counts (coordinador) |
| `POST` | `/application-call/` | `/api/application-call/` | abrir convocatoria para una actividad (coordinador) |
| `GET` | `/application-call/available` | `/api/application-call/available` | convocatorias aplicables al perfil del laborante. **Aún no entregado por backend**: ver [módulo application-calls](src/modules/application-calls/README.md) |
| `POST` | `/application-call/{id}/applications` | `/api/application-call/{id}/applications` | responder `aceptada`/`rechazada` (laborante) |
| `GET` | `/application-call/{id}/applications` | `/api/application-call/{id}/applications` | listar postulaciones de una convocatoria (coordinador) |
| `PATCH` | `/application-call/{id}/applications` | `/api/application-call/{id}/applications` | confirmar selección y cerrar convocatoria (coordinador) |

> El backend expone además endpoints exclusivos para la conectividad con
> Google Calendar; el frontend **no** los usa ni está planeado implementarlos,
> por lo que no existen rutas `/calendar/*` en el cliente.

## Arquitectura de autenticación

La autenticación se compone de:

- Firebase Auth en el cliente
- validación del ID token con el backend
- sesión del usuario en contexto React

### Flujo principal

1. El usuario hace login con Google.
2. Firebase devuelve un `User` de Firebase.
3. El `AuthProvider` escucha cambios de sesión.
4. `authApi.verifySession(user)` hace `GET /auth/verify` con el ID token en `Authorization: Bearer ...`.
5. El backend valida el token y devuelve la sesión del usuario (`email`, `name`, etc.).
6. Si el backend rechaza la sesión (`401` o `403`), la app marca la sesión como no autenticada.

### Protección de rutas

- `AuthGuard` restringe acceso por sesión **y** enruta al laborante según el
  estado de su perfil (ver [Flujos del laborante](#flujos-del-laborante));
  el laborante `aprobado` puede navegar **todas** las rutas del dashboard
  (no se lo devuelve a `/` desde otras rutas).
- El guard no redirige por errores del backend de forma silenciosa; el cliente maneja la respuesta y puede cerrar la sesión si corresponde.
- La autorización **por ruta** vive en los route groups del dashboard:
  `RoleGuard` en el layout de `(coordinador)` o `(laborante)` redirige a `/`
  cuando el rol no coincide. El backend sigue siendo la autoridad (`403`).
- El shell del dashboard (sidebar, footer y área de contenido) se pinta
  **siempre**: los guards solo cubren el contenido de `<main>` y, mientras
  resuelven, muestran un skeleton (`PageSkeleton`) en vez de una pantalla en
  blanco. El menú del sidebar muestra placeholders hasta conocer el rol, para
  no pintar el menú de un rol equivocado.

#### `AuthGuard` vs `RoleGuard`

| | `AuthGuard` | `RoleGuard` |
|---|---|---|
| Pregunta | ¿hay sesión válida? (con `requiredRole` opcional) | ¿es este rol? (`requiredRole` es obligatorio) |
| Sin sesión | `router.replace("/login")` | `router.replace("/login")` (defensa; en la práctica no ocurre: el `AuthGuard` externo ya redirigió) |
| Rol distinto | `router.replace("/")` solo si se pasó `requiredRole` | `router.replace("/")`, es su único trabajo |
| Dónde se usa | fronteras de la app: layout `(dashboard)`, layout del onboarding | dentro de un layout ya autenticado: grupos `(coordinador)` / `(laborante)` |
| Render | muestra `"Cargando…"` hasta decidir | mismo patrón, sin parpadeo del contenido denegado |
| Peticiones que dispara | monta `StaffStatusProvider`: **una** llamada a `GET /student-staff/me` por ruta protegida (solo con sesión laborante; los coordinadores no disparan nada) | ninguna, y **no debe** sumar lógica de perfil |

`RoleGuard` existe por responsabilidad y por costo de red: separa "¿hay
sesión?" de "¿este rol puede ver esta ruta?". Si se protegiera por rol
reutilizando `AuthGuard` dentro del grupo, cada entrada a `/historial` o
`/constancias` dispararía una **segunda** llamada a `GET /student-staff/me`
(una del layout `(dashboard)` y otra del guard anidado). Verificación: en la
pestaña Network debe aparecer **una** sola llamada a ese endpoint por carga;
`RoleGuard` es la pieza que garantiza que no se duplique.

#### Matriz ruta → rol

| Ruta | Coordinador | Laborante |
|---|---|---|
| `/` | sí | sí |
| `/calendario` | sí | sí |
| `/invitaciones` | sí | sí |
| `/configuracion` | sí | sí |
| `/linea-tiempo`, `/trazabilidad`, `/informes`, `/actividades`, `/equipo`, `/miembros`, `/solicitudes` | sí | no |
| `/historial`, `/constancias` | no | sí |
| `/login`, `/paso-1..3` (onboarding), `/status` | no | sí |

Regla: toda ruta **nueva** de gestión se crea dentro de
`src/app/(dashboard)/(coordinador)/` (o `(laborante)/`); una ruta creada fuera
de ambos grupos queda compartida para ambos roles.

## Flujos del laborante

Todo el enrutamiento de un laborante depende de un único dato: el `status` de
`GET /api/student-staff/me`.

> **Importante:** `GET /api/auth/verify` **no** devuelve el estado del perfil. 
> Ese dato sale siempre de `GET /student-staff/me` con `useStaffProfileCheck`.

### Mapa estado → ruta

| Estado | Ruta | Qué se muestra |
|---|---|---|
| `sin_perfil` | `/paso-1` … `/paso-3` | formulario de registro |
| `pendiente` | `/status` | "Tu perfil está en revisión" |
| `rechazado` | `/status` | "Tu perfil fue rechazado" |
| `aprobado` | `/` (y el resto del dashboard) | dashboard; libre en `/`, `/calendario`, `/invitaciones`, `/historial`, `/constancias`, `/configuracion`, … |

La regla vive en un solo archivo: `src/modules/auth/staff-routes.ts`
(`routeForStaffStatus`, `shouldRedirect`, `isOnboardingPath`).
`shouldRedirect` trata `/` como **área permitida** para el `aprobado`: solo
se lo expulsa del onboarding (`/paso-*`) y de `/status`, nunca de otras
rutas del dashboard.

### Piezas que participan

| Pieza | Archivo | Rol |
|---|---|---|
| `AuthProvider` / `useAuth` | `modules/auth/providers/auth-provider.tsx` | sesión global (Firebase + `GET /auth/verify`): `status`, `session.role` |
| `useStaffProfileCheck` | `modules/student-staff/hooks/useStaffProfileCheck.ts` | consulta `GET /student-staff/me`; expone `{ state, profileStatus, refresh }` (`state`: `idle \| loading \| ready \| error`) |
| `StaffStatusProvider` / `useStaffStatus` | `modules/auth/providers/staff-status-provider.tsx` | corre la consulta **una sola vez** y la reparte a todos los hijos del `AuthGuard` (guard, gate, `/status`, paso 3) |
| `AuthGuard` | `modules/auth/components/AuthGuard.tsx` | sesión + rol + **enrutamiento** por estado (fuente única de redirecciones) |
| `OnboardingGate` | `modules/student-staff/components/OnboardingGate.tsx` | limpia el borrador de `localStorage` de quien ya registró; no redirige |
| `OnboardingProvider` / `useOnboarding` | `modules/student-staff/providers/onboarding-provider.tsx` | borrador del formulario entre pasos |
| `PostLoginRedirect` | `modules/student-staff/components/PostLoginRedirect.tsx` | decide la ruta destino tras iniciar sesión (fuera del `AuthGuard`, por eso consulta con su propio `useStaffProfileCheck`) |
| `LoginForm` | `modules/auth/components/LoginForm/LoginForm.tsx` | login con Google; también enruta al laborante tras autenticar (usa `routeForStaffStatus`) |
| `/status` | `app/(auth)/(onboarding)/status/page.tsx` | vista de pendiente/rechazado + reintento + cerrar sesión |
| `paso-3` | `app/(auth)/(onboarding)/paso-3/page.tsx` | `POST` del perfil y salto inmediato a `/status` |

Composición de árbol para la autenticación:
```text
app/(auth)/(onboarding)/layout.tsx
└─ AuthGuard
   └─ StaffStatusProvider
      └─ AuthGuardInner
         └─ OnboardingProvider
            └─ OnboardingGate
               └─ /paso-1 | /paso-2 | /paso-3 | /status
```

Composición de árbol para el dashboard:

```text
app/(dashboard)/layout.tsx
└─ AuthGuard
   └─ StaffStatusProvider
      └─ AuthGuardInner
         └─ (dashboard)
```


### Flujo 1 — Login

1. Google → `User` de Firebase → `AuthProvider` valida con `GET /auth/verify`.
2. Si el rol es `laborante`, `LoginForm` habilita `useStaffProfileCheck` y
   espera `GET /student-staff/me`.
3. `router.replace(routeForStaffStatus(status))`: formulario, `/status` o dashboard.
4. Si la consulta falla → `/paso-1` (no se bloquea el registro; el `409` de
   duplicado protege contra registros repetidos).

### Flujo 2 — Carga de una ruta protegida

1. El layout monta `<AuthGuard requiredRole="…">`, que monta
   `StaffStatusProvider` (solo consulta si hay sesión con rol `laborante`).
2. Mientras no haya estado confirmado, `AuthGuard` muestra "Cargando…" y **no**
   renderiza los hijos: un pendiente nunca ve un frame del dashboard ni un
   aprobado un frame del formulario. Los coordinadores pasan directo (sin consulta).
3. Con el estado listo, `shouldRedirect(target, pathname)` decide la ruta:
   para el `aprobado`, `/` es área libre (solo se lo expulsa de `/paso-*` y
   `/status`); para el resto, redirige si el destino difiere de la ruta actual.
4. Ya dentro, `OnboardingGate` limpia el borrador si `profileStatus !== "sin_perfil"`.

### Flujo 3 — Registro (paso 1 → paso 3 → `/status`)

1. `paso-1` hace `router.push("/paso-2")`. No rebota: `/paso-1`, `/paso-2` y
   `/paso-3` se consideran **la misma ruta** (`isOnboardingPath`).
2. `paso-3` ejecuta `POST /student-staff/profile`; la respuesta trae
   `status: "pendiente"`.
3. `clearDraft()` → **`await refresh()`** → `router.replace(routeForStaffStatus(created.status))`.
4. El `refresh()` es imprescindible: actualiza el contexto *antes* de navegar.
   Sin él, `AuthGuard` enrutaría con el valor viejo (`sin_perfil`) y te
   devolvería al formulario.

```text
paso-3 ── POST /student-staff/profile ──► { status: "pendiente" }
   │ clearDraft()
   │ await refresh()   → StaffStatusProvider: sin_perfil → pendiente
   └─ replace("/status")  → AuthGuard ve target=/status, pathname=/status → se queda
```

### Flujo 4 — Vista `/status`

- Lee `useStaffStatus()` (mismo estado que `AuthGuard`, sin llamada extra).
- `pendiente` / `rechazado` → tarjeta correspondiente + botón **Cerrar sesión**
  (la pantalla no tiene menú lateral, es un callejón sin salida).
- `sin_perfil` / `aprobado` → devuelve `null` mientras `AuthGuard` redirige.
- `state === "error"` → mensaje + **Reintentar** (`refresh()`).

### Flujo 5 — Fallos y edge cases

| Situación | Comportamiento |
|---|---|
| `GET /student-staff/me` falla (`state: "error"`) | `AuthGuard` no redirige (no se enruta con datos desconocidos), `/status` ofrece reintentar, el login cae a `/paso-1`; el `409` de duplicado sigue protegiendo |
| Refresco en curso (`loading` con dato previo) | se conserva el último estado conocido y **no** se redirige; la redirección se dispara al resolverse |
| Estado desconocido del backend | no hay destino → se queda donde está |
| Ya registró y entra al formulario | `AuthGuard` lo manda a su ruta y `OnboardingGate` limpia el borrador |
| Enrutamiento sin bucles | solo redirige si `target !== pathname`, salvo cuando ambos son pasos del formulario |

### Mock del laborante

Con `NEXT_PUBLIC_USE_MOCK_API=true`, `student-staff.mock.ts` mantiene el estado
del perfil en memoria (`sin_perfil` → `aprobado` al crear el perfil): al
finalizar el onboarding, `paso-3` salta **directo al dashboard** sin pasar por
`/status` ni requerir que un coordinador apruebe. Para recorrer a mano el flujo
de aprobación (formulario → `/status` → decisión), cambia el `status` del mock
(`createStaffProfile` y/o `getMyStaffProfile`) a `pendiente`.

## Módulos principales

```text
src/
├── app/
│   ├── (auth)/
│   │   ├── login/
│   │   └── (onboarding)/
│   └── (dashboard)/
│       ├── (coordinador)/   # rutas de gestión (solo coordinador)
│       ├── (laborante)/      # rutas personales (solo laborante)
│       ├── calendario/       # compartido
│       ├── configuracion/    # compartido
│       └── invitaciones/     # compartido
├── components/
│   ├── layout/
│   └── ui/
├── lib/
│   ├── api/
│   ├── firebase.ts
│   ├── auth-errors.ts
│   └── utils.ts
├── modules/
│   ├── academics/
│   ├── activities/
│   ├── application-calls/
│   ├── auth/
│   ├── calendar/
│   ├── dashboard/
│   ├── invitations/
│   └── student-staff/
└── ...
```

### `src/modules/auth`

Contiene:
- `api/auth.api.ts`: `GET /auth/verify` (sesión)
- `providers/auth-provider.tsx`: sesión global del usuario
- `providers/staff-status-provider.tsx`: consulta `GET /student-staff/me` una vez por ruta protegida y la reparte por contexto
- `components/*`: `LoginForm`, guards (`AuthGuard`, `RoleGuard`)
- `staff-routes.ts`: reglas de enrutamiento del laborante por estado de perfil

Nota de dependencias: `auth` importa `student-staff` (el hook
`useStaffProfileCheck`, usado por `StaffStatusProvider` y `LoginForm`) y
`student-staff` importa `auth` (para leer la sesión). Existe un ciclo de
imports entre ambos módulos; es aceptado porque solo se cruzan hooks y
componentes (no valores top-level que se ejecuten al cargar el módulo).

### `src/modules/student-staff`

Módulo del perfil del laborante (espejo del backend `student_staff`):

- `api/student-staff.api.ts`: `GET /student-staff/me`, `POST /student-staff/profile`, `GET /student-staff` (lista, coordinador), `PATCH /student-staff/{staffId}/status`, `GET /student-staff/availability`, `POST /student-staff/availability/upload`, `PATCH`/`DELETE /student-staff/availability/comment`
- `providers/onboarding-provider.tsx`: borrador del onboarding (localStorage)
- `hooks/useStaffProfileCheck.ts`: estado del perfil (`sin_perfil`, `pendiente`, …)
- `hooks/useMyAvailability.ts`: horario del periodo vigente (`schedule`, `loading`, `error`, `refresh`, `period`, `setSchedule`); lo usa `LaboranteDashboard` y baja por props a los cards
- `components/*`: `OnboardingGate`, `PostLoginRedirect`, `LaboranteRequestList`, `FieldError`, `AcademicSchedule` (tabla de bloques + botón "Actualizar"), `ScheduleComment` (comentario con guardar/eliminar), `ScheduleDropzone` (dropzone de planilla compartido), `ScheduleUploadModal` (modal para re-subir la planilla)
- `lib/schedule-file.ts`: validación de la planilla (`.xlsx`/`.xls`, ≤10MB) usada por el dropzone
- `validation.ts`: reglas de los formularios (RUT, teléfono, fechas)
- `types/student-profile.ts`: DTOs del perfil
- `types/schedule.ts`: DTOs del horario (`ClassBlock`, `AcademicScheduleResponse`)

Importa `auth` (para leer la sesión) y **también es importado por `auth`**
(véase nota de ciclo en `src/modules/auth`).

### `src/modules/activities` (dominio)

```text
src/modules/activities/
├─ api/     activities.api.ts → GET/POST/DELETE /activities/ (+ mock, DTOs, mapper)
├─ types/   activity.ts: modelo compartido (Activity, ActivityType, ActivityStatus, ACTIVITY_TYPES)
├─ hooks/   useActivities: consulta por rango (events, loading, error, createActivity)
└─ lib/     date.ts: monthWindow(date) → ventana de consulta (mes visible ±1)
```

### `src/modules/calendar` (vista)

```text
src/modules/calendar/
├─ components/  Calendar, MiniCalendar, ActivityFormModal, EventPill, NewActivityButton, …
├─ providers/   calendar-store: solo la fecha visible (date/setDate)
├─ hooks/       useNow (reloj para "ahora")
├─ lib/         fechas, colores, formatos, métricas y layout de eventos
└─ types/       CalendarView, CalendarSlot
```

**Regla de dependencias**

- la vista (`calendar`) importa al dominio (`activities`) y a `components/ui`;
  **no** importa `auth`.
- el dominio (`activities`) importa `lib/api` y `auth` (para el `user` de la
  sesión); no importa a nadie más.
- `auth` no importa `activities` ni `calendar` → **sin ciclos posibles**.
- las vistas de historial y trazabilidad importan `activities` (dominio) y
  **nunca** `calendar`.
- el rol se consulta en la capa que decide la UI (página o dashboard), no
  dentro de la vista del calendario.

### `src/modules/application-calls` (convocatorias)

Contrato completo en [src/modules/application-calls/README.md](src/modules/application-calls/README.md). Resumen:

```text
src/modules/application-calls/
├─ api/          application-calls.api.ts → GET/POST /application-call/, GET /available,
│                POST/GET/PATCH /{id}/applications (+ mock, DTOs, mapper)
├─ hooks/        useApplicationCalls(scope): lista por rol, apply/cancel optimistas
├─ lib/          call-responses.storage.ts: respuestas del laborante en localStorage
└─ components/   ConvocatoriaFormModal, CallDetailActions, CallApplicantsModal, DegreeMultiselect
```

Puede importar de `activities` y `academics`; jamás al revés. La vista
`/invitaciones` consume este módulo, no sus DTOs.

### `src/modules/invitations` (vista)

Componentes `CoordinadorInvitations` y `LaboranteInvitations` (página
compartida `/invitaciones`); consumen `useApplicationCalls` de
`application-calls`. No tiene API propia.

## Onboarding

El onboarding tiene tres pasos:

1. datos personales
2. datos académicos
3. revisión y envío del perfil

Antes de renderizar cualquier paso, `AuthGuard` consulta
`GET /api/student-staff/me` y enruta según el estado (ver
[Flujos del laborante](#flujos-del-laborante)):

- `sin_perfil` → se queda en el formulario (`/paso-1` … `/paso-3`)
- `pendiente` / `rechazado` → `/status`
- `aprobado` → `/`

Si la consulta falla, se muestra el formulario igual (el backend rechaza
duplicados con `409`). Al terminar el paso 3, la app limpia el borrador,
refresca el estado y muestra de inmediato la pantalla de "en revisión".

Se guarda el borrador en estado local y se envía al backend con:

```ts
await studentStaffApi.createStaffProfile(user, profile)
```

que termina haciendo:

```http
POST /api/student-staff/profile
```

## Calendario

La vista del calendario (`src/modules/calendar`) separa datos de navegación:

- `CalendarStateProvider` (`calendar/providers/calendar-store`): solo la
  fecha visible (`date`/`setDate`), compartida entre el MiniCalendar y la
  grilla. No toca el backend ni `auth`.
- `useActivities(monthWindow(date))` (dominio `activities`): trae las
  actividades del rango, expone `loading`/`error` y `createActivity`. Es el
  mismo hook que usan los dashboards y usarán historial/trazabilidad.

### Permisos

- Coordinadores pueden crear y cancelar actividades (el rol se consulta en la
  página `/calendario` o en el dashboard, no en la vista).
- Laborantes pueden ver actividades, pero no deben poder mutarlas.

## Modo mock

La app soporta `NEXT_PUBLIC_USE_MOCK_API=true` para simular respuestas del backend en desarrollo.

Esto es útil para:
- trabajar sin backend activo
- testear UI sin depender del servidor
- evitar fallos en entornos no preparados

El módulo `student-staff` además mantiene el estado del perfil del laborante en memoria
(`sin_perfil` → `aprobado` al registrar), ver
[Mock del laborante](#mock-del-laborante).

Si se activa en producción, la app lanza un error al iniciar para evitar despliegues con mocks activos.

## Ejecución local

```bash
npm install
npm run dev
```

Luego abre:

```text
http://localhost:3000
```

## Despliegue con Docker

El frontend se sirve como **build estático** (`next.config.ts` usa
`output: "export"` → archivos en `out/`) en un contenedor Nginx que **solo sirve
archivos estáticos**. El proxy `/api`, las redes Docker y el stack completo los
gestiona el **repo de deployment**, que levanta el sistema en la VPS. Referencias:
modelo en `gestion-vinculacion-docs/deployment/modelo-despliegue.md` y nginx del
host en `gestion-vinculacion-infrastructure`.

### Qué aporta este repo

- `Dockerfile` multi-stage: `node:24-slim` instala con `npm ci` y buildea la
  SPA; `nginx:1-alpine-slim` sirve `out/` con `nginx/nginx.conf` (estáticos).
- Las variables `NEXT_PUBLIC_*` se inyectan como `--build-arg` en **build**
  (Next las inlinea en el JS); en runtime no existen. El build falla si faltan
  las críticas de Firebase.
- En producción `NEXT_PUBLIC_API_URL` se deja **vacía**: el navegador llama al
  mismo origen (`https://<dominio>/api/...`) y el proxy del repo de deployment
  reenvía al backend. Así el build no depende del dominio.
- `compose.yaml` y `nginx/local-testing.conf` son **solo para pruebas locales**
  (agregan el proxy `/api` sobre la imagen); no forman parte del despliegue.

### Levantar local (pruebas)

```bash
# 1. Red externa compartida con el backend
docker network create edge

# 2. Crear un .env junto al compose.yaml con las NEXT_PUBLIC_FIREBASE_*
#    (mismos nombres que .env.local.example; NEXT_PUBLIC_API_URL puede quedar vacía)

# 3. Build + up
docker compose up -d --build
```

App en `http://localhost:8080`. **Usa `localhost`, no `127.0.0.1`**: el login con
Google falla con "dominio no autorizado" porque Firebase incluye `localhost` en
Authorized domains por defecto pero no `127.0.0.1` (se puede agregar en la
consola de Firebase si se prefiere).

Para que el proxy local alcance el backend, conéctalo con el alias `backend`:

```bash
docker network connect --alias backend edge gestion-vinculacion-backend
```

**Hay que repetirlo cada vez que el contenedor del backend se recrea**
(`docker compose down/up`): la conexión manual no sobrevive a la recreación y
`/api/*` responde 502 con `backend could not be resolved`.

### Checklist de despliegue (imagen)

- [ ] `.env` con las `NEXT_PUBLIC_FIREBASE_*` reales (se usan en el build)
- [ ] Imagen construida con esas variables (local o CI) y desplegada por el
      repo de deployment
- [ ] Dominio agregado en Firebase Console → Authentication → Settings →
      Authorized domains

## Notas de mantenimiento

- El cliente HTTP debe ser la única capa que haga `fetch` al backend.
- Todas las rutas del backend deben ir con prefijo `/api` dentro del helper, salvo excepciones explícitas como `/health`.
- Los errores HTTP se manejan centralmente en `src/lib/api/errors.ts`.
- El manejo de sesión no debe redirigir a `/login` desde la capa HTTP; eso queda en la UI.

