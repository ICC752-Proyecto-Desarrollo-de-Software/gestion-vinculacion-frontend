# Gestión de Vinculación — Frontend

Frontend para el Sistema de Gestión de Vinculación Temprana de la Universidad de La Frontera. Permite a **laborantes** crear su perfil mediante un onboarding de 3 pasos, y a **ambos roles** usar el dashboard (calendario de actividades sincronizado con Google Calendar vía backend); los **coordinadores** además gestionan actividades.

## Stack

- **Next.js 16** (App Router) + **React 19** + **TypeScript**
- **CSS Modules** como sistema de estilos primario (+ tokens de diseño globales en `src/app/globals.css`)
- **lucide-react** para iconos
- **Firebase Authentication** (login con cuenta institucional, popup de Google)
- **Backend FastAPI** (`http://127.0.0.1:8000`) que valida los ID tokens de Firebase y expone el calendario (Google Calendar)


## Puesta en marcha

```bash
cp .env.local.example .env.local   # completar valores
npm install
npm run dev                        # http://localhost:3000
```

### Variables de entorno (`.env.local`)

| Variable | Descripción |
|---|---|
| `NEXT_PUBLIC_FIREBASE_*` | Configuración del proyecto Firebase (consola → Project settings) |
| `NEXT_PUBLIC_API_URL` | URL base del backend, ej. `http://127.0.0.1:8000` |
| `NEXT_PUBLIC_USE_MOCK_API` | `"true"` simula las respuestas del backend (solo desarrollo; lanza error si `NODE_ENV=production`) |
| `NEXT_PUBLIC_IS_CREATED` | `"true"` simula correo con cuenta ya creada (tras login → `/`); `"false"` simula cuenta nueva (tras login → `/paso-1`). **Placeholder** hasta que el backend exponga `has_profile` (ver TODOs) |


## Arquitectura de autenticación

### Flujo de login (end-to-end)

```
LoginForm (src/modules/auth/components/LoginForm/LoginForm.tsx, Google popup)
    → Firebase autentica al usuario (client SDK)
    → onAuthStateChanged se dispara (login / logout / restauración de sesión)
    → AuthProvider pone status = "loading"  →  UI bloqueada
    → verifySession(user):  GET /auth/verify  con  Authorization: Bearer <idToken>
        → 200: backend devuelve { email, name, role, status }
             status = "authenticated"  +  session guardada en el contexto
        → 401/403 o error:
             status = "unauthenticated"  +  error  +  signOut(auth)
    → LoginForm observa status y redirige:
        - cuenta nueva  → /paso-1
        - cuenta creada  → /
```

Regla clave: `status === "authenticated"` significa que **Firebase autenticó al usuario Y el backend validó su ID token**. Mientras tanto el estado es `"loading"` y ninguna ruta protegida se muestra.

Se usa `onAuthStateChanged` (y no `onIdTokenChanged`) para validar solo en login, logout y restauración — no en cada renovación horaria del token.

### Roles

Roles calculados por el backend a partir del dominio del correo (placeholder mientras no haya persistencia):

```ts
type UserRole = "coordinador" | "laborante";
```

La respuesta de `GET /auth/verify` incluye además `status` (estado de la cuenta, `null` por ahora — no confundir con el `status` de sesión de React).

### Endpoints usados (auth + calendario)

| Método | Ruta | Cuándo | En `src/lib/api.ts` |
|---|---|---|---|
| `GET` | `/auth/verify` | Tras cada login/restauración | `verifySession(user)` → `AuthSession \| null` |
| `POST` | `/auth/student/profile` | Al finalizar el paso 3 | `createStudentProfile(user, profile)` |
| `GET` | `/calendar/events` | Al montar/cambiar de mes el calendario | `getCalendarEvents(user, { timeMin, timeMax, maxResults })` → `CalendarEvent[]` |
| `POST` | `/calendar/events` | Al crear una actividad (solo coordinador) | `createCalendarEvent(user, payload)` → `CalendarEvent` |
| `DELETE` | `/calendar/events/{event_id}` | — (expuesto, **sin UI todavía**) | `deleteCalendarEvent(user, eventId)` |

Todas reciben el `User` de Firebase, obtienen el ID token con `getIdToken()` y lo adjuntan como Bearer. **No usan `apiFetch`** (pendiente): este redirigiría a `/login` ante un 401 y provocaría bucles durante login/registro.

Códigos: `401` → sesión rechazada/expirada (retornan `null` o lanzan "Tu sesión expiró…"); `403` en calendario → "solo los coordinadores…"; otros errores → se extrae `detail` de FastAPI (incluye validaciones `422`) y se muestra el mensaje en la UI.

Para el calendario, `api.ts` además traduce entre el contrato del backend y la UI: `mapBackendEventToCalendar()` y `mapCalendarToBackendCreate()` (en `src/lib/api.ts`), usando tipos de `src/modules/activities/calendar/types/types.ts`.

### Modo mock

Con `NEXT_PUBLIC_USE_MOCK_API=true` no hay peticiones reales: se simulan respuestas (el ID token de Firebase sí se obtiene de verdad). Útil para desarrollar sin backend arriba. Aplica también al calendario: `getCalendarEvents`/`createCalendarEvent`/`deleteCalendarEvent` operan sobre un store en memoria (`mockEventsStore`) con 4 eventos de ejemplo. Lanza error si `NODE_ENV=production`.

## Providers y contexto

### `AuthProvider` (`src/modules/auth/providers/auth-provider.tsx`)

Colocado en `app/layout.tsx` (cubre también `/login`). Mantiene **un único** listener de Firebase para toda la app y expone:

```ts
const { user, session, status, error } = useAuth();
```

| Campo | Descripción |
|---|---|
| `user` | Usuario de Firebase (solo cuando `status === "authenticated"`) |
| `session` | `{ email, name, role, status }` devuelto por el backend |
| `status` | `"loading" \| "authenticated" \| "unauthenticated"` |
| `error` | Mensaje si el backend rechazó la sesión |

### `OnboardingProvider` (`src/modules/auth/providers/onboarding-provider.tsx`)

Colocado en el layout de `(auth)/(onboarding)`. Comparte el **borrador** del formulario entre los pasos 1 → 2 → 3:

```ts
const { draft, updateDraft, clearDraft } = useOnboarding();
```

- `draft`: `StudentProfileDraft` (parcial del perfil + partes de la fecha de nacimiento).
- Se persiste en `localStorage` (`onboarding:student-profile-draft`) → un F5 no pierde lo tipeado.
- Se limpia automáticamente al enviar el perfil con éxito.

## Guards de rutas

### `AuthGuard` (`src/modules/auth/components/AuthGuard.tsx`)

Renderiza contenido solo con sesión válida; acepta `requiredRole` opcional (`UserRole` **o** `UserRole[]`):

| Estado | Comportamiento |
|---|---|
| `loading` | Muestra "Cargando…" (no redirige aún) |
| `unauthenticated` | `router.replace("/login")` |
| `authenticated` + rol fuera de `requiredRole` | `router.replace("/")` |
| `authenticated` + rol permitido (o sin `requiredRole`) | Renderiza `children` |

> Importante: protege la **interfaz**, no los datos. La seguridad real la garantiza el backend validando el ID token en cada petición (p. ej. `POST/DELETE /calendar/events` devuelven `403` a laborantes).

### Aplicación

- `src/app/(dashboard)/layout.tsx` → `<AuthGuard requiredRole={["laborante", "coordinador"]}>` + `<CalendarStateProvider>` + `<Sidebar>`: el dashboard está abierto a **ambos roles**; el Sidebar muestra un menú distinto según `session.role`. (Dentro de `/`, `page.tsx` elige `CoordinadorDashboard` o `LaboranteDashboard` según el rol.)
- `src/app/(auth)/(onboarding)/layout.tsx` → `<AuthGuard requiredRole="laborante">` + `<OnboardingProvider>`: solo laborantes ven el onboarding; un coordinador autenticado es redirigido a `/`.

## Onboarding (crear perfil de laborante)

Wizard de 3 pasos bajo `/paso-1`, `/paso-2`, `/paso-3`. Los datos se acumulan en el borrador y se envían **una sola vez** al final.

| Paso | Contenido | Campos |
|---|---|---|
| 1 | Datos personales | `full_name`, `rut`, `birth_date` (día/mes/año), `phone` |
| 2 | Datos académicos | `enrollment_number`, `faculty`, `career` |
| 3 | Documentación + envío | Archivo (aún no se envía) + botón "Finalizar registro" |

Al finalizar se arma `StudentProfile` (`birth_date` en `YYYY-MM-DD`) y se llama `createStudentProfile()` → `POST /auth/student/profile`. El archivo del paso 3 **no se envía** todavía: el endpoint solo recibe los campos del perfil.

Los `<option>` de facultad/carrera usan el texto completo como `value`, porque el backend espera strings legibles (ej. `"Facultad de Ingeniería y Ciencias"`), no claves.

### Validación (`src/modules/auth/validation.ts`)

Módulo propio (sin dependencias) compartido por los 3 pasos. Todas las reglas:

- **Todos los campos son obligatorios.**
- RUT: formato chileno + dígito verificador (`12.345.678-5` ✓).
- Fecha de nacimiento: calendario real (rechaza 31/02) y no futura.
- Teléfono: 8–15 dígitos, admite `+`, espacios y guiones.
- Matrícula: `6–12 dígitos` con sufijo opcional `-N` (ej. `202312345-1`).
- Nombre: mínimo 3 caracteres.

Comportamiento en la UI:

- `validateDraft(draft, fields)` → mapa campo → mensaje.
- Errores **inline** bajo cada campo, renderizados por `src/modules/auth/components/FieldError/FieldError.tsx` (borde rojo, `aria-invalid`, `aria-describedby`, `role="alert"`).
- El botón **no avanza de paso** mientras haya campos inválidos; el foco salta al primer inválido.
- El error se borra al escribir en el campo.
- El paso 3 revalida **todo** el borrador antes del POST (protege contra `localStorage` manipulado o pasos incompletos) y muestra la lista de errores sin llamar al backend.

Los formularios usan `noValidate`: el feedback es 100% el propio (consistente entre navegadores), no la burbuja nativa del HTML.

## Estilos (CSS Modules)

- Cada `page.tsx` / `layout.tsx` / componente tiene su `*.module.css` junto al archivo (p. ej. `paso-1/page.module.css`).
- Convención de clases: bloque `page`, elementos `page__title`, modificadores `page__button--…` (BEM).
- Tokens globales (`src/app/globals.css`): `--color-bg`, `--color-text`, `--color-muted`, `--color-line`, `--color-hover`, `--color-accent`, `--color-on-accent`, `--color-now`, `--color-activity-default`. El dark mode está declarado pero **sobrescrito a los valores claros** (aún no aplica).
- `src/lib/utils.ts` expone `cn()` (concatena clases filtrando `undefined/null/false`), herencia de la época de Tailwind.
- No hay `tailwind.config`: Tailwind v4 corre por PostCSS, ver nota en **Stack**.

## Componentes compartidos (`src/components/`)

| Componente | Ruta | Uso |
|---|---|---|
| `Sidebar` | `layout/Sidebar/Sidebar.tsx` | Menú lateral persistente del dashboard; `menuItemsCoordinador` / `menuItemsLaborante` según rol, colapso responsive y cierre de sesión |
| `Kpi` | `ui/Kpi/Kpi.tsx` | Tarjeta de métrica (`title`, `value`, `icon`) — dashboard coordinador |
| `Activity` (`ActivityCard`) | `ui/Activity/Activity.tsx` | Tarjeta de actividad próxima |
| `Modal` | `ui/Modal/Modal.tsx` | Shell de diálogo basado en el `<dialog>` nativo (foco, Escape y backdrop lo maneja el navegador); lo usan los modales del calendario |
| `AcademicSchedule` | `ui/AcademicSchedule/AcademicSchedule.tsx` | Horario académico — dashboard laborante |
| `AnotationsSection` | `ui/AnotationsSection/AnotationsSection.tsx` | Anotaciones de disponibilidad (estado local, sin backend) — dashboard laborante |

Componentes de `modules/` no son compartidos: cada módulo tiene sus `components/` internos (`auth/components/…`, `activities/calendar/components/…`, `dashboard/components/…`).

## Dashboard (`src/modules/dashboard/`)

`src/app/(dashboard)/page.tsx` renderiza según `session.role`:

- **`CoordinadorDashboard`**: grilla con métricas (`Kpi`), accesos rápidos (crear actividad, informes) y `MiniCalendar`.
- **`LaboranteDashboard`**: próximas actividades (`ActivityCard`), `HorarioAcademico`, `MiniCalendar` y `AnotationsSection` (anotaciones solo en memoria).

Ambos consumen `useCalendarState()` (calendario compartido). Las métricas y las listas de actividades aún son **datos de ejemplo hardcodeados**.

### Rutas

| Ruta | Estado |
|---|---|
| `/` | Funcional (dashboard por rol) |
| `/calendario` | Funcional: `Calendar`, `MiniCalendar`, `NewActivityButton`, `ActivityFormModal` |
| `/actividades`, `/linea-tiempo`, `/invitaciones`, `/equipo`, `/trazabilidad`, `/informes`, `/historial`, `/constancias`, `/configuracion` | **Placeholders** (solo `<h1>`) |

## Calendario de actividades (`src/modules/activities/calendar/`)

Módulo con `components/`, `hooks/` (`useNow`), `lib/` (`colors`, `date`, `events`, `formats`, `metrics`), `providers/` y `types/`.

### `CalendarStateProvider` (`providers/calendar-store.tsx`)

Colocado en `src/app/(dashboard)/layout.tsx` (compartido por dashboard y `/calendario`):

```ts
const { role, canCreateActivity, events, date, setDate, loading, error, createActivity, refreshEvents } = useCalendarState();
```

- `role` deriva de `session.role`; `canCreateActivity = role === "coordinador"`.
- Al montar (y al cambiar `date`) llama `GET /calendar/events` con rango `[mes anterior, +2 meses]` y `maxResults: 250`.
- `createActivity(event)` → `mapCalendarToBackendCreate()` → `POST /calendar/events` → agrega el evento retornado y salta la vista a su fecha.
- Errores de red se exponen en `error` y se pintan en la página.

Vistas: `MonthView`, `TimeGrid`, `EventPill` (subcomponentes de `Calendar`), más `MiniCalendar`, `CalendarDetailsModal` y `ActivityFormModal`/`ActivityForm`.

## Estructura

```
src/
├── app/
│   ├── layout.tsx                    # Raíz: AuthProvider
│   ├── globals.css                   # Tokens de diseño + estilos base
│   ├── (auth)/
│   │   ├── layout.tsx                # Panel institucional (login + onboarding)
│   │   ├── login/page.tsx            # Login con Google (solo compone LoginForm)
│   │   └── (onboarding)/
│   │       ├── layout.tsx            # AuthGuard(laborante) + OnboardingProvider
│   │       ├── paso-1/page.tsx       # Datos personales
│   │       ├── paso-2/page.tsx       # Datos académicos
│   │       └── paso-3/page.tsx       # Documentación + envío final
│   └── (dashboard)/
│       ├── layout.tsx                # AuthGuard(ambos roles) + CalendarStateProvider + Sidebar
│       ├── page.tsx                  # Dashboard por rol → CoordinadorDashboard | LaboranteDashboard
│       ├── calendario/page.tsx       # Calendario de actividades (funcional)
│       ├── actividades/page.tsx      # placeholders (solo <h1>)
│       ├── linea-tiempo/  invitaciones/  equipo/
│       ├── trazabilidad/  informes/  historial/
│       └── constancias/   configuracion/
├── components/                       # Compartidos entre módulos (antes estaban en modules/)
│   ├── layout/Sidebar/               # Sidebar con menú por rol
│   └── ui/                           # Kpi, Activity, Modal, AcademicSchedule, AnotationsSection
├── lib/
│   ├── api.ts                        # Cliente HTTP: auth + calendario + mappers
│   ├── firebase.ts                   # Init del SDK de Firebase
│   ├── auth-errors.ts                # Mensajes en español para errores de Firebase
│   └── utils.ts                      # cn() para concatenar clases
└── modules/
    ├── auth/
    │   ├── providers/
    │   │   ├── auth-provider.tsx     # Contexto global de sesión
    │   │   └── onboarding-provider.tsx # Borrador compartido del onboarding
    │   ├── components/
    │   │   ├── AuthGuard.tsx         # Guard de rutas (sesión + rol)
    │   │   ├── LoginForm/            # LoginForm.tsx + LoginForm.module.css
    │   │   └── FieldError/           # Mensaje de error inline accesible
    │   ├── validation.ts             # Reglas de validación (zero-dependency)
    │   └── types/
    │       ├── session.ts            # AuthSession, UserRole
    │       └── student-profile.ts    # StudentProfile, StudentProfileDraft
    ├── activities/calendar/
    │   ├── components/
    │   │   ├── Calendar/             # + MonthView/, TimeGrid/, EventPill/
    │   │   ├── MiniCalendar/
    │   │   ├── ActivityFormModal/    # + ActivityForm/
    │   │   ├── CalendarDetailsModal/
    │   │   └── NewActivityButton/
    │   ├── hooks/useNow.ts
    │   ├── lib/                      # colors, date, events, formats, metrics
    │   ├── providers/calendar-store.tsx
    │   └── types/types.ts
    └── dashboard/
        └── components/
            ├── CoordinadorDashboard/
            └── LaboranteDashboard/
```

Convención: cada página, layout y componente lleva su `*.module.css` hermano (los componentes de la carpeta `ui/` y `layout/` también); los archivos `.tsx` sin CSS propio son presentacionales puros o placeholders.

## Depuración

- **Consola** (TEMP, marcas `// TEMP` en el código — borrar cuando se confirme el flujo):
  - `[api] GET /auth/verify → 200 {…}`
  - `[onboarding] borrador → perfil a enviar {…}`
  - `[api] POST /auth/student/profile ← envío {…}` / `→ 200 {…}` / `✗ detalle`
  - `[mock api] …` cuando el modo mock intercepta una llamada (auth y `/calendar/events`)
- **Network (DevTools)**: pestaña `auth` → ver payload, cabeceras (`Authorization: Bearer`) y status de cada llamada.
- **Application → Local Storage**: clave `onboarding:student-profile-draft` con el borrador acumulado.

## TODOs

- [ ] **Reentrar al onboarding ya registrado**: hoy un laborante con perfil creado puede volver a `/paso-1..3`. Estándar: fuente de verdad en el backend + guard que redirija al dashboard. Opción recomendada: `has_profile: boolean` en `GET /auth/verify` (reemplazando el placeholder `NEXT_PUBLIC_IS_CREATED`); alternativa: `GET /auth/student/profile` con `404` = sin perfil.
- [ ] **Orden de pasos**: impedir entrar directo a `/paso-2` o `/paso-3` sin completar los anteriores (validar subconjuntos del borrador y redirigir al primer paso incompleto).
- [ ] **Subida de documentos**: el archivo del paso 3 no se envía; el backend aún no expone endpoint de subida.
- [ ] **`apiFetch`**: cliente general con Bearer + manejo centralizado de 401 (referenciado en la doc de `api.ts`, aún no implementado).
- [ ] **Edición de perfil**: consumir `GET /auth/student/profile` y actualizar con `PUT` (no repetir el onboarding). La ruta `/configuracion` ya existe pero es placeholder.
- [ ] **Rutas placeholder del dashboard**: `/actividades`, `/linea-tiempo`, `/invitaciones`, `/equipo`, `/trazabilidad`, `/informes`, `/historial`, `/constancias` y `/configuracion` solo muestran un `<h1>`.
- [ ] **Datos de ejemplo en dashboards**: métricas (`Kpi`), próximas actividades y anotaciones vienen de arrays hardcodeados / estado local; moverlos al backend. Las anotaciones ni siquiera se persisten en `localStorage`.
- [ ] **Eliminar actividad sin UI**: `deleteCalendarEvent()` (`DELETE /calendar/events/{id}`) existe en `api.ts` pero ningún componente lo llama.
- [ ] **Terminar migración a CSS Modules**: retirar `tailwindcss` + `@tailwindcss/postcss` y el `@import "tailwindcss"` de `globals.css`, y reemplazar las clases utilitarias residuales en `app/(dashboard)/calendario/page.tsx`.
- [ ] **Dark mode**: `globals.css` declara la rama `prefers-color-scheme: dark` pero la sobrescribe con los valores claros; habilitarla cuando el diseño lo soporte.
- [ ] **Logs TEMP**: quitar los `console.log` de depuración de `api.ts` y `paso-3/page.tsx`.
- [ ] **Tipos generados de Next**: `LayoutProps` en `app/layout.tsx` se resuelve al correr `next dev`/`next build`; el chequeo aislado de `tsc --noEmit` lo reporta como error preexistente.
