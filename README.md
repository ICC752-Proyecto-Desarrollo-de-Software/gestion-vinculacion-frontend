# Gestión de Vinculación — Frontend

Frontend del sistema de gestión de vinculación temprana de la Universidad de La Frontera.

Incluye:
- flujo de autenticación con Firebase
- onboarding de 3 pasos para estudiantes/laborantes
- dashboard por rol
- calendario de actividades sincronizado con un backend FastAPI
- estructura modular por dominio (`auth`, `activities/calendar`, `dashboard`)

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
request("/calendar/events", { user })
```

Esto termina llamando a:

- `GET /api/auth/verify`
- `POST /api/student-staff/profile`
- `GET /api/calendar/events`

Importante: `GET /health` no forma parte del patrón de este proyecto, porque el cliente ya agrega el prefijo `/api` por defecto. Si el backend expone `/health`, se debe consumir fuera del helper `request()` o ajustando el cliente para ese caso específico.

## Endpoints gestionados por el frontend

### Autenticación

| Método | Ruta del cliente | Ruta backend final | Uso |
|---|---|---|---|
| `GET` | `/auth/status` | `/api/auth/status` | comprobar estado autenticado del usuario |
| `GET` | `/auth/verify` | `/api/auth/verify` | validar Firebase ID token y devolver sesión |
| `PATCH` | `/auth/student/{email}/status` | `/api/auth/student/{email}/status` | cambiar estado del estudiante |

### Laborantes

| Método | Ruta del cliente | Ruta backend final | Uso |
|---|---|---|---|
| `GET` | `/student-staff/me` | `/api/student-staff/me` | estado del laborante (`sin_perfil`, `pendiente`, …) |
| `POST` | `/student-staff/profile` | `/api/student-staff/profile` | registrar el perfil del laborante |

### Catálogo académico

| Método | Ruta del cliente | Ruta backend final | Uso |
|---|---|---|---|
| `GET` | `/academic/faculties` | `/api/academic/faculties` | listar facultades (select del paso 2) |
| `GET` | `/academic/degrees` | `/api/academic/degrees` | listar carreras (select del paso 2) |

### Calendario

| Método | Ruta del cliente | Ruta backend final | Uso |
|---|---|---|---|
| `GET` | `/calendar/status` | `/api/calendar/status` | estado del calendario |
| `GET` | `/calendar/events` | `/api/calendar/events` | listar eventos |
| `POST` | `/calendar/events` | `/api/calendar/events` | crear evento |
| `GET` | `/calendar/events/{event_id}` | `/api/calendar/events/{event_id}` | obtener evento |
| `PATCH` | `/calendar/events/{event_id}` | `/api/calendar/events/{event_id}` | actualizar evento |
| `DELETE` | `/calendar/events/{event_id}` | `/api/calendar/events/{event_id}` | eliminar evento |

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
  estado de su perfil (ver [Flujos del laborante](#flujos-del-laborante)).
- El guard no redirige por errores del backend de forma silenciosa; el cliente maneja la respuesta y puede cerrar la sesión si corresponde.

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
| `aprobado` | `/` | dashboard |

La regla vive en un solo archivo: `src/modules/auth/staff-routes.ts`
(`routeForStaffStatus`, `shouldRedirect`, `isOnboardingPath`).

### Piezas que participan

| Pieza | Archivo | Rol |
|---|---|---|
| `AuthProvider` / `useAuth` | `modules/auth/providers/auth-provider.tsx` | sesión global (Firebase + `GET /auth/verify`): `status`, `session.role` |
| `useStaffProfileCheck` | `modules/auth/hooks/useStaffProfileCheck.ts` | consulta `GET /student-staff/me`; expone `{ state, profileStatus, refresh }` (`state`: `idle \| loading \| ready \| error`) |
| `StaffStatusProvider` / `useStaffStatus` | `modules/auth/providers/staff-status-provider.tsx` | corre la consulta **una sola vez** y la reparte a todos los hijos del `AuthGuard` (guard, gate, `/status`, paso 3) |
| `AuthGuard` | `modules/auth/components/AuthGuard.tsx` | sesión + rol + **enrutamiento** por estado (fuente única de redirecciones) |
| `OnboardingGate` | `modules/auth/components/OnboardingGate.tsx` | limpia el borrador de `localStorage` de quien ya registró; no redirige |
| `OnboardingProvider` / `useOnboarding` | `modules/auth/providers/onboarding-provider.tsx` | borrador del formulario entre pasos |
| `LoginForm` | `modules/auth/components/LoginForm/LoginForm.tsx` | redirige tras login (fuera del `AuthGuard`, por eso consulta con su propio `useStaffProfileCheck`) |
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
   solo redirige si el destino difiere de la ruta actual.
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

Con `NEXT_PUBLIC_USE_MOCK_API=true`, `auth.mock.ts` mantiene el estado del
perfil en memoria (`sin_perfil` → `pendiente` al crear el perfil), así se puede
recorrer el flujo completo (formulario → `/status`) sin backend. Para simular
aprobación o rechazo, cambia `staffStatus`.

## Módulos principales

```text
src/
├── app/
│   ├── (auth)/
│   │   ├── login/
│   │   └── (onboarding)/
│   └── (dashboard)/
├── components/
│   ├── layout/
│   └── ui/
├── lib/
│   ├── api/
│   ├── firebase.ts
│   ├── auth-errors.ts
│   └── utils.ts
├── modules/
│   ├── auth/
│   ├── activities/
│   └── dashboard/
└── ...
```

### `src/modules/auth`

Contiene:
- `api/auth.api.ts`: llamadas HTTP reales
- `api/auth.mock.ts`: implementación simulada (estado del perfil en memoria)
- `staff-routes.ts`: regla estado del perfil → ruta (`routeForStaffStatus`, `shouldRedirect`)
- `providers/auth-provider.tsx`: sesión global del usuario
- `providers/staff-status-provider.tsx`: estado del perfil del laborante compartido
- `providers/onboarding-provider.tsx`: borrador del onboarding
- `hooks/useStaffProfileCheck.ts`: consulta `GET /student-staff/me` y su `refresh()`
- `components/*`: formularios, guards (`AuthGuard`, `OnboardingGate`), validaciones, errores inline

### `src/modules/activities/calendar`

Contiene:
- `api/calendar.api.ts`: llamadas a eventos del calendario
- `providers/calendar-store.tsx`: estado del calendario en la app
- `components/*`: calendario, modal, formulario, mini calendario
- `types/*`: tipos de dominio y DTOs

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
await authApi.createStaffProfile(user, profile)
```

que termina haciendo:

```http
POST /api/student-staff/profile
```

## Calendario

El calendario usa un `CalendarStateProvider` que:

- obtiene eventos desde el backend
- permite crear y eliminar actividades
- resuelve permisos por rol
- sincroniza la vista de calendario con el estado global

### Permisos

- Coordinadores pueden crear, editar y eliminar eventos.
- Laborantes pueden ver eventos, pero no deben poder mutarlos.

## Modo mock

La app soporta `NEXT_PUBLIC_USE_MOCK_API=true` para simular respuestas del backend en desarrollo.

Esto es útil para:
- trabajar sin backend activo
- testear UI sin depender del servidor
- evitar fallos en entornos no preparados

El mock de `auth` además mantiene el estado del perfil del laborante en memoria
(`sin_perfil` → `pendiente` al registrar), ver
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

## Notas de mantenimiento

- El cliente HTTP debe ser la única capa que haga `fetch` al backend.
- Todas las rutas del backend deben ir con prefijo `/api` dentro del helper, salvo excepciones explícitas como `/health`.
- Los errores HTTP se manejan centralmente en `src/lib/api/errors.ts`.
- El manejo de sesión no debe redirigir a `/login` desde la capa HTTP; eso queda en la UI.

