# Gestión de Vinculación — Frontend

Frontend para el Sistema de Gestión de Vinculación Temprana de la Universidad de La Frontera. Permite a **laborantes** crear su perfil mediante un onboarding de 3 pasos y a **coordinadores** gestionar las actividades del programa.

## Stack

- **Next.js 16** (App Router) + **React 19** + **TypeScript**
- **Tailwind CSS v4**
- **Firebase Authentication** (login con cuenta institucional, popup de Google)
- **Backend FastAPI** (`http://127.0.0.1:8000`) que valida los ID tokens de Firebase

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
LoginForm (Google popup)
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

### Endpoints usados

| Método | Ruta | Cuándo | En `src/lib/api.ts` |
|---|---|---|---|
| `GET` | `/auth/verify` | Tras cada login/restauración | `verifySession(user)` → `AuthSession \| null` |
| `POST` | `/auth/student/profile` | Al finalizar el paso 3 | `createStudentProfile(user, profile)` |

Ambas funciones reciben el `User` de Firebase, obtienen el ID token con `getIdToken()` y lo adjuntan como Bearer. **No usan `apiFetch`** (pendiente): este redirigiría a `/login` ante un 401 y provocaría bucles durante login/registro.

Códigos: `401/403` → sesión rechazada/expirada (retornan `null` o lanzan error de sesión); otros errores → se extrae `detail` de FastAPI (incluye validaciones `422`) y se muestra el mensaje en la UI.

### Modo mock

Con `NEXT_PUBLIC_USE_MOCK_API=true` no hay peticiones reales: se simulan respuestas (el ID token de Firebase sí se obtiene de verdad). Útil para desarrollar sin backend arriba.

## Providers y contexto

### `AuthProvider` (`src/modules/auth/auth-provider.tsx`)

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

### `OnboardingProvider` (`src/modules/auth/onboarding-provider.tsx`)

Colocado en el layout de `(auth)/(onboarding)`. Comparte el **borrador** del formulario entre los pasos 1 → 2 → 3:

```ts
const { draft, updateDraft, clearDraft } = useOnboarding();
```

- `draft`: `StudentProfileDraft` (parcial del perfil + partes de la fecha de nacimiento).
- Se persiste en `localStorage` (`onboarding:student-profile-draft`) → un F5 no pierde lo tipeado.
- Se limpia automáticamente al enviar el perfil con éxito.

## Guards de rutas

### `AuthGuard` (`src/modules/auth/auth-guard.tsx`)

Renderiza contenido solo con sesión válida; acepta `requiredRole` opcional:

| Estado | Comportamiento |
|---|---|
| `loading` | Muestra "Cargando…" (no redirige aún) |
| `unauthenticated` | `router.replace("/login")` |
| `authenticated` + rol distinto a `requiredRole` | `router.replace("/")` |
| `authenticated` + rol correcto | Renderiza `children` |

> Importante: protege la **interfaz**, no los datos. La seguridad real la garantiza el backend validando el ID token en cada petición.

### Aplicación

- `app/(dashboard)/layout.tsx` → `<AuthGuard requiredRole="laborante">`: el dashboard actual es solo para laborantes; un coordinador autenticado es redirigido (comentario TODO en el layout: cambiar cuando existan los dos dashboards).
- `app/(auth)/(onboarding)/layout.tsx` → `<AuthGuard requiredRole="laborante">` + `<OnboardingProvider>`: solo laborantes ven el onboarding.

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
- Errores **inline** bajo cada campo (borde rojo, `aria-invalid`, `aria-describedby`, `role="alert"`).
- El botón **no avanza de paso** mientras haya campos inválidos; el foco salta al primer inválido.
- El error se borra al escribir en el campo.
- El paso 3 revalida **todo** el borrador antes del POST (protege contra `localStorage` manipulado o pasos incompletos) y muestra la lista de errores sin llamar al backend.

Los formularios usan `noValidate`: el feedback es 100% el propio (consistente entre navegadores), no la burbuja nativa del HTML.

## Estructura

```
src/
├── app/
│   ├── layout.tsx                 # Raíz: AuthProvider
│   ├── (auth)/
│   │   ├── layout.tsx             # Panel institucional (login + onboarding)
│   │   ├── login/page.tsx         # Login con Google
│   │   └── (onboarding)/
│   │       ├── layout.tsx         # AuthGuard(laborante) + OnboardingProvider
│   │       ├── paso-1/page.tsx    # Datos personales
│   │       ├── paso-2/page.tsx    # Datos académicos
│   │       └── paso-3/page.tsx    # Documentación + envío final
│   └── (dashboard)/
│       └── layout.tsx             # AuthGuard + Sidebar
├── lib/
│   ├── api.ts                     # Cliente HTTP: verifySession, createStudentProfile
│   ├── firebase.ts                # Init del SDK de Firebase
│   └── auth-errors.ts             # Mensajes en español para errores de Firebase
└── modules/
    └── auth/
        ├── auth-provider.tsx      # Contexto global de sesión
        ├── auth-guard.tsx         # Guard de rutas (sesión + rol)
        ├── onboarding-provider.tsx# Borrador compartido del onboarding
        ├── validation.ts          # Reglas de validación (zero-dependency)
        ├── components/
        │   ├── login-form.tsx
        │   └── field-error.tsx    # Mensaje de error inline accesible
        └── types/
            ├── session.ts         # AuthSession, UserRole
            └── student-profile.ts # StudentProfile, StudentProfileDraft
```

## Depuración

- **Consola** (TEMP, marcas `// TEMP` en el código — borrar cuando se confirme el flujo):
  - `[api] GET /auth/verify → 200 {…}`
  - `[onboarding] borrador → perfil a enviar {…}`
  - `[api] POST /auth/student/profile ← envío {…}` / `→ 200 {…}` / `✗ detalle`
  - `[mock api] …` cuando el modo mock intercepta una llamada
- **Network (DevTools)**: pestaña `auth` → ver payload, cabeceras (`Authorization: Bearer`) y status de cada llamada.
- **Application → Local Storage**: clave `onboarding:student-profile-draft` con el borrador acumulado.

## TODOs

- [ ] **Reentrar al onboarding ya registrado**: hoy un laborante con perfil creado puede volver a `/paso-1..3`. Estándar: fuente de verdad en el backend + guard que redirija al dashboard. Opción recomendada: `has_profile: boolean` en `GET /auth/verify` (reemplazando el placeholder `NEXT_PUBLIC_IS_CREATED`); alternativa: `GET /auth/student/profile` con `404` = sin perfil.
- [ ] **Orden de pasos**: impedir entrar directo a `/paso-2` o `/paso-3` sin completar los anteriores (validar subconjuntos del borrador y redirigir al primer paso incompleto).
- [ ] **Subida de documentos**: el archivo del paso 3 no se envía; el backend aún no expone endpoint de subida.
- [ ] **`apiFetch`**: cliente general con Bearer + manejo centralizado de 401 (referenciado en la doc de `api.ts`, aún no implementado).
- [ ] **Edición de perfil**: ruta de configuración que consuma `GET /auth/student/profile` y actualice con `PUT` (no repetir el onboarding).
- [ ] **Logs TEMP**: quitar los `console.log` de depuración de `api.ts` y `paso-3/page.tsx`.
- [ ] **Tipos generados de Next**: `LayoutProps` en `app/layout.tsx` se resuelve al correr `next dev`/`next build`; el chequeo aislado de `tsc --noEmit` lo reporta como error preexistente.
