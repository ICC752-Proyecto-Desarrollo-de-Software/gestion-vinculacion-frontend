# Gestión de Vinculación — Frontend

Frontend del sistema de gestión de vinculación temprana de la Universidad de La Frontera.

Incluye:
- flujo de autenticación con Firebase
- onboarding de 3 pasos para estudiantes/laborantes
- dashboard por rol
- calendario de actividades sincronizado con un backend FastAPI
- estructura modular por dominio (`auth`, `student-staff`, `activities/calendar`, `academics`, `dashboard`)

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

- `AuthGuard` restringe acceso por sesión.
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
| Peticiones que dispara | ninguna hoy (solo lee la sesión de `AuthProvider`) | ninguna, y **no debe** sumar lógica de perfil |

`RoleGuard` existe por responsabilidad y por costo de red: separa "¿hay
sesión?" de "¿este rol puede ver esta ruta?". Si se protegiera por rol
reutilizando `AuthGuard` dentro del grupo, y ese guard llegara a consultar el
perfil del laborante, cada entrada a `/historial` o `/constancias`
dispararía una **segunda** llamada a `GET /student-staff/me` (una del layout
`(dashboard)` y otra del guard anidado). Verificación: en la pestaña Network
debe aparecer **una** sola llamada a ese endpoint por carga. Hoy ese endpoint
solo lo piden `OnboardingGate` (onboarding) y `PostLoginRedirect` (tras el
login), así
que la prueba sirve como test de regresión si `RoleGuard` crece.

#### Matriz ruta → rol

| Ruta | Coordinador | Laborante |
|---|---|---|
| `/` | sí | sí |
| `/calendario` | sí | sí |
| `/invitaciones` | sí | sí |
| `/configuracion` | sí | sí |
| `/linea-tiempo`, `/trazabilidad`, `/informes`, `/actividades`, `/equipo` | sí | no |
| `/historial`, `/constancias` | no | sí |
| `/login`, `/paso-1..3` (onboarding) | no | sí |

Regla: toda ruta **nueva** de gestión se crea dentro de
`src/app/(dashboard)/(coordinador)/` (o `(laborante)/`); una ruta creada fuera
de ambos grupos queda compartida para ambos roles.

## Módulos principales

```text
src/
├── app/
│   ├── (auth)/
│   │   ├── login/
│   │   └── (onboarding)/
│   └── (dashboard)/
│       ├── (coordinador)/   # rutas de gestión (solo coordinador)
│       └── (laborante)/      # rutas personales (solo laborante)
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
│   ├── auth/
│   ├── activities/
│   ├── dashboard/
│   └── student-staff/
└── ...
```

### `src/modules/auth`

Contiene:
- `api/auth.api.ts`: `GET /auth/verify` (sesión)
- `providers/auth-provider.tsx`: sesión global del usuario
- `components/*`: `LoginForm`, guards (`AuthGuard`, `RoleGuard`)

Depende solo de sí mismo: **no** importa `student-staff`. El estado del perfil
del laborante se consulta desde la capa `app` (`PostLoginRedirect` en
`(auth)/login/`), lo que evita un ciclo de dependencias entre módulos.

### `src/modules/student-staff`

Módulo del perfil del laborante (espejo del backend `student_staff`):

- `api/student-staff.api.ts`: `GET /student-staff/me`, `POST /student-staff/profile`
- `providers/onboarding-provider.tsx`: borrador del onboarding (localStorage)
- `hooks/useStaffProfileCheck.ts`: estado del perfil (`sin_perfil`, `pendiente`, …)
- `components/*`: `OnboardingGate`, `FieldError`
- `validation.ts`: reglas de los formularios (RUT, teléfono, fechas)
- `types/student-profile.ts`: DTOs del perfil

Importa `auth` (para leer la sesión) pero no es importado por `auth`.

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

Antes de mostrar el formulario, el frontend consulta `GET /api/student-staff/me`:
si el laborante ya registró su perfil (`status` distinto de `sin_perfil`), se lo
redirige al dashboard sin volver a pedirle los datos. Si la consulta falla, se
muestra el formulario igual (el backend rechaza duplicados con `409`).

Se guarda el borrador en estado local y se envía al backend con:

```ts
await studentStaffApi.createStaffProfile(user, profile)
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

