# Módulo `auth` — Autenticación, sesión y guards

Módulo transversal encargado de la autenticación de usuarios mediante **Firebase Authentication**, validación autoritativa de tokens con el backend **FastAPI**, control de acceso a rutas mediante **Guards**, redirección optimista con el **Proxy de Next.js 16** y renderizado de estados de carga libre de parpadeos (*zero-flash*).

---

## 1. Arquitectura del Módulo

```text
src/modules/auth/
├── api/                    # Cliente HTTP hacia /api/auth/verify (real y mock)
│   ├── auth.api.ts
│   ├── auth.dto.ts
│   ├── auth.mock.ts
│   ├── auth.types.ts
│   └── index.ts
├── components/
│   ├── AuthGuard.tsx       # Guard principal de sesión y rol
│   ├── AuthLoadingView.tsx # Vista de carga full-screen accesible y zero-flash
│   ├── LoginForm/          # Formulario e inicio con Google
│   └── RoleGuard.tsx       # Guard de autorización por sub-rol en el dashboard
├── providers/
│   ├── auth-provider.tsx   # Estado global de sesión (useAuth)
│   └── staff-status-provider.tsx # Consulta única de perfil GET /student-staff/me
├── staff-routes.ts         # Resolución de rutas según perfil del laborante
└── types/
    └── session.ts          # Tipos AuthSession y UserRole
```

---

## 2. Flujo de Sesión y Ciclo de Vida

El estado de autenticación (`useAuth()`) maneja tres estados:
- `"loading"`: restaurando sesión de Firebase o validando el ID token contra el backend.
- `"authenticated"`: Firebase autenticó al usuario **y** el backend validó exitosamente su ID token.
- `"unauthenticated"`: sin sesión activa o sesión rechazada por el backend.

```
Usuario interactúa (Login / F5 / Restore)
               │
               ▼
   onAuthStateChanged (Firebase)
       ├── Sin usuario ───────► status: "unauthenticated"
       │                        └── Limpia cookie `vct_session`
       │
       └── Con usuario ───────► status: "loading"
                                    │
                                    ▼
                      GET /api/auth/verify (Backend)
                         ├── 200 OK ──► status: "authenticated"
                         │              └── Fija cookie `vct_session` (rol)
                         │
                         └── 401/403 ─► status: "unauthenticated"
                                        ├── Limpia cookie `vct_session`
                                        └── signOut(Firebase)
```

> **Regla de seguridad:** Protegemos la interfaz en el cliente para brindar una buena experiencia de usuario; la seguridad real es garantizada por el backend FastAPI, que valida el ID token Bearer en cada petición HTTP mediante `request()` en `@/lib/api/http.ts`.

---

## 3. Protección de Rutas: Guards y Prevención de Flash

### `AuthGuard`
- Ubicado en [AuthGuard.tsx](file:///home/linuxuser/projects/ufro/vct/gestion-vinculacion-frontend/src/modules/auth/components/AuthGuard.tsx).
- Envuelve las rutas protegidas. Mientras `status !== "authenticated"`, muestra por defecto `<AuthLoadingView />` y no expone sus hijos.
- Si la sesión no es válida, redirige a `/login`.
- Para laborantes (`role === "laborante"`), espera la resolución de su perfil (`StaffStatusProvider`) y enruta adecuadamente (`sin_perfil` → `/paso-1`, `pendiente|rechazado` → `/status`, `aprobado` → `/`).

### `RoleGuard`
- Ubicado en [RoleGuard.tsx](file:///home/linuxuser/projects/ufro/vct/gestion-vinculacion-frontend/src/modules/auth/components/RoleGuard.tsx).
- Se utiliza en los route groups específicos (`(coordinador)/layout.tsx` y `(laborante)/layout.tsx`).
- Si `status !== "authenticated"`, muestra `<AuthLoadingView />`.
- Si el usuario está autenticado pero no posee el rol requerido, ejecuta `router.replace("/")` mostrando mientras tanto el `fallback` interno (típicamente `PageSkeleton`), sin desmontar el shell del dashboard.

### Aislamiento en `DashboardLayout`
En [src/app/(dashboard)/layout.tsx](file:///home/linuxuser/projects/ufro/vct/gestion-vinculacion-frontend/src/app/(dashboard)/layout.tsx), `<AuthGuard>` envuelve la **totalidad** del layout:
- `Sidebar`, `footer`, `main` y los proveedores (`CalendarStateProvider`, `SheetStackProvider`, `ActivityDetailProvider`, etc.) solo se montan una vez confirmada la sesión.
- Ningún usuario anónimo ve el sidebar ni el footer antes de ser redirigido a `/login`.
- `PageSkeleton` se reserva para carga de datos dentro de páginas autenticadas (`loading.tsx`).

---

## 4. Proxy de Next.js 16 y Cookie Optimista

Conforme a la convención introducida en **Next.js 16** (donde `middleware.ts` fue reemplazado por `proxy.ts`), se implementó [src/proxy.ts](file:///home/linuxuser/projects/ufro/vct/gestion-vinculacion-frontend/src/proxy.ts):

- **Objetivo:** Ejecutar comprobaciones optimistas en el servidor antes de renderizar cualquier ruta.
  - Sin cookie `vct_session` a ruta protegida → Redirección instantánea a `/login`.
  - Con cookie `vct_session` navegando a `/login` → Redirección al dashboard `/`.
- **Gestión de la cookie:** A través de [src/lib/session-cookie.ts](file:///home/linuxuser/projects/ufro/vct/gestion-vinculacion-frontend/src/lib/session-cookie.ts), la cookie `vct_session` se sincroniza en el cliente en cada cambio de estado de `AuthProvider` y en los manejadores de cierre de sesión (`SidebarFooter` y `/status`).
- **Compatibilidad con Static Export:** Dado que la aplicación se compila de forma estática (`output: "export"` para despliegue en Nginx/Docker), la cookie se manipula en el cliente (`SameSite=Lax`), evitando endpoints dinámicos de servidor incompatibles con la exportación estática.

---

## 5. `AuthLoadingView` y Logotipos Adaptativos (*Zero-Flash*)

El componente [AuthLoadingView.tsx](file:///home/linuxuser/projects/ufro/vct/gestion-vinculacion-frontend/src/modules/auth/components/AuthLoadingView.tsx) ofrece una pantalla de carga accesible a pantalla completa (`role="status"`, `aria-live="polite"`).

### El problema del parpadeo (*flash*) con estado de React
Si se utiliza un estado de React (`useState` / `useEffect`) para alternar la ruta de una imagen según el tema, ocurre un parpadeo visible en modo oscuro:
1. El componente se monta con el estado por defecto (`"light"`).
2. Pinta el logo claro en la carga inicial / hidratación.
3. El `useEffect` detecta el tema oscuro y actualiza el estado.
4. Se re-renderiza y cambia la imagen al logo oscuro tras ~500–1000 ms.

### Solución: Alternancia 100% por CSS
En [app/layout.tsx](file:///home/linuxuser/projects/ufro/vct/gestion-vinculacion-frontend/src/app/layout.tsx), un script en el `<head>` asigna de forma síncrona `data-theme="dark"` o `data-theme="light"` al elemento `<html>` **antes** de que el navegador comience a procesar el `<body>`.

Aprovechando esto, [AuthLoadingView.module.css](file:///home/linuxuser/projects/ufro/vct/gestion-vinculacion-frontend/src/modules/auth/components/AuthLoadingView.module.css) delega la alternancia al CSS:
1. Se incluyen ambos logos en el DOM (`/logo_ufro_carga.png` y `/logo_ufro_carga_lt.png`).
2. CSS oculta y muestra el logo adecuado en el **frame 0**:

```css
/* Modo claro por defecto */
.auth-loading__logo--light { display: block; }
.auth-loading__logo--dark  { display: none; }

/* Modo oscuro inmediato por selector global de data-theme (0 ms de parpadeo) */
:global([data-theme="dark"]) .auth-loading__logo--light { display: none !important; }
:global([data-theme="dark"]) .auth-loading__logo--dark  { display: block !important; }

/* Fallback de preferencia del SO */
@media (prefers-color-scheme: dark) {
  :global(:root:not([data-theme="light"])) .auth-loading__logo--light { display: none !important; }
  :global(:root:not([data-theme="light"])) .auth-loading__logo--dark  { display: block !important; }
}
```

### Logotipos disponibles en `public/`
- **UFRO Carga (`AuthLoadingView`):**
  - `logo_ufro_carga.png`: Versión en azul institucional UFRO para fondos claros (514 × 443 px).
  - `logo_ufro_carga_lt.png`: Versión en blanco puro para fondos oscuros (514 × 443 px).
- **UFRO Sidebar (`SidebarHeader`):**
  - `logo_ufro.png`: Versión horizontal para fondos claros (1303 × 442 px).
  - `logo_ufro_lt.png`: Versión horizontal en blanco para fondos oscuros (1303 × 442 px).
- **VcT Auth (`(auth)/layout.tsx`):**
  - `logo_vct_lt.png`: Versión en blanco puro sobre el fondo azul brand del panel lateral de autenticación (904 × 904 px).

### Manejo de Aspect Ratio en `next/image`
Ambas imágenes de carga tienen dimensiones intrínsecas de **514 × 443 px**.
Para evitar la advertencia de consola:
`"Image has either width or height modified, but not the other..."`
Se declaran explícitamente las dimensiones base en el componente junto al estilo en línea de preservación de aspecto:
```tsx
<Image
  src="/logo_ufro_carga.png"
  alt="UFRO Vinculación Temprana"
  width={514}
  height={443}
  style={{ width: "auto", height: "auto" }}
  className={styles["auth-loading__logo"]}
  priority
/>
```

---

## 6. Verificación de Calidad

```bash
npm run lint       # Valida reglas ESLint en todo el proyecto
npm run typecheck  # Genera tipos de Next.js y valida TypeScript
npm run build      # Compila la exportación estática a out/
```
