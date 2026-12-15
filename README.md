<h1 align="center">Gestión de Vinculación — Frontend</h1>

<div align="center">
  <p>
    <a href="https://nextjs.org">
      <img src="https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white" alt="Next.js">
    </a>
    <a href="https://react.dev">
      <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React">
    </a>
    <a href="https://www.typescriptlang.org">
      <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript">
    </a>
    <a href="https://github.com/css-modules/css-modules">
      <img src="https://img.shields.io/badge/CSS_Modules-1572B6?style=for-the-badge&logo=css&logoColor=white" alt="CSS Modules">
    </a>
    <a href="https://firebase.google.com/docs/auth">
      <img src="https://img.shields.io/badge/Firebase-Auth-DD2C00?style=for-the-badge&logo=firebase&logoColor=white" alt="Firebase Authentication">
    </a>
    <a href="https://www.docker.com">
      <img src="https://img.shields.io/badge/Docker-Nginx-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker">
    </a>
  </p>
</div>

## Descripción

Frontend de la plataforma de **Gestión de Vinculación Temprana** de la
Universidad de La Frontera, desarrollado con **Next.js 16** (App Router,
build estático), **React 19**, **TypeScript**, **CSS Modules** y
**Firebase Authentication**, consumiendo un backend **FastAPI**.

---

## 1. Estructura del Proyecto

El proyecto sigue una estructura modular orientada a dominio y organizada en
capas.

```text
gestion-vinculacion-frontend/
├── src/
│   ├── app/                 # Router de Next.js: ruta = carpeta con page.tsx
│   │   ├── (auth)/          # Login y onboarding (paso-1..3, /status)
│   │   └── (dashboard)/     # App autenticada: (coordinador)/, (laborante)/
│   │                        # y rutas compartidas (calendario, convocatorias, configuración)
│   ├── components/          # UI compartida sin dominio
│   │   ├── layout/          # Sidebar, PageSkeleton
│   │   └── ui/              # Modal, SideSheet, Skeleton, Kpi, ErrorState, …
│   ├── lib/                 # Código transversal
│   │   ├── api/             # Cliente HTTP único (config, http, errors, mock)
│   │   └── firebase.ts      # Cliente de Firebase Auth
│   ├── styles/              # Clases CSS reutilizables
│   └── modules/             # Módulos de negocio (partición de dominio)
│       ├── auth/            # Sesión, AuthGuard/RoleGuard (transversal)
│       ├── student-staff/   # Perfil y horario del laborante
│       ├── activities/      # Dominio de actividades
│       ├── application-calls/  # Convocatorias
│       ├── attendance/      # Asistencia
│       ├── reports/         # Informes y exportación de pagos
│       ├── academics/       # Catálogo de facultades y carreras
│       ├── calendar/        # Vista de calendario
│       ├── dashboard/       # Vistas de inicio por rol
│       └── invitations/     # Invitaciones a actividades
├── public/                  # Estáticos (logos, favicon)
├── nginx/                   # Config de proxy y estáticos del contenedor
├── Dockerfile               # Build estático + Nginx
├── compose.yaml             # Levantamiento local con proxy /api
└── .env.local.example       # Plantilla de variables de entorno
```

Cada módulo usa la misma estructura interna:

```text
src/modules/[module_name]/
├── api/          # Cliente del endpoint: <módulo>.api.ts, .types, .dto, .mock + index.ts
├── components/   # Componentes React (carpeta PascalCase con su .module.css)
├── hooks/        # use<Nombre>.ts
├── providers/    # Context/estado del módulo
├── lib/          # Helpers puros del dominio
├── types/        # Modelos y DTOs de dominio
└── README.md     # Contrato con el backend (opcional)
```

### Regla de Dependencia entre Capas

Para mantener el código ordenado y desacoplado, las dependencias fluyen
siempre en una sola dirección:

```text
page / component → hooks · providers → api → lib/api (cliente HTTP) → backend
```

- **Pages y componentes**: consumen `hooks`, `providers` y `components`.
  Nunca llaman a `fetch` ni conocen rutas del backend.
- **Hooks**: orquestan datos (`api/`, `providers/`, `types/`). No renderizan
  componentes.
- **Providers**: exponen estado de sesión o de vista; pueden montar
  componentes solo de su propio módulo.
- **Api**: única capa que habla con el backend (`request()` en
  `src/lib/api/http.ts`). No importa hooks, componentes ni providers.
- **Types y lib**: hojas; no importan React ni la capa `api/`.

### Regla de Dependencia entre Módulos

- `src/lib/**` y `src/components/**` nunca importan de `modules/`.
- Los módulos de dominio (`auth`, `student-staff`, `activities`,
  `application-calls`, `academics`, `calendar`) pueden ser importados por
  otros; los módulos de vista (`dashboard`, `invitations`) no tienen `api/`
  y nadie los importa.
- Las importaciones cruzadas se hacen desde `components/`, `hooks/` o
  `providers/`, en el sentido declarado en el `README.md` del módulo
  (p. ej. `application-calls` → `activities`, nunca al revés).
- `auth` es transversal: lo importan todos. Solo importa `student-staff`
  (ciclo aceptado: cruza únicamente hooks y componentes).

---

## 2. Cómo Correr el Proyecto

### Requisitos Previos

- Node.js 24 (ver `.nvmrc`).
- Proyecto Firebase configurado (web app con Google como proveedor).
- Backend corriendo en la URL de `NEXT_PUBLIC_API_URL`
  (`http://127.0.0.1:8000` por defecto), o modo mock activado.

### Pasos

1. **Configurar el archivo `.env.local`**:

   ```bash
   cp .env.local.example .env.local
   ```

   *(Completa las credenciales de Firebase; el resto tiene valores de
   desarrollo.)*

2. **Instalar dependencias y arrancar en desarrollo**:

   ```bash
   npm install
   npm run dev
   ```

   La app queda en `http://localhost:3000`.

3. **Verificar tipos y lint** (opcional):

   ```bash
   npm run lint
   npm run typecheck
   ```

### Variables de entorno

| Variable | Descripción |
|---|---|
| `NEXT_PUBLIC_FIREBASE_*` | Configuración del proyecto Firebase (obligatorias en build) |
| `NEXT_PUBLIC_API_URL` | URL base del backend. En producción se deja **vacía**: el navegador llama al mismo origen y el proxy de nginx reenvía `/api` al backend |
| `NEXT_PUBLIC_USE_MOCK_API` | `"true"` para simular respuestas del backend (solo desarrollo; falla el build si es `true` en producción) |
| `NEXT_PUBLIC_MOCK_USER_ROLE` | `"coordinador"` \| `"laborante"`: rol de la sesión mock |
| `NEXT_PUBLIC_MOCK_USER_EMAIL` | Email del usuario mock |

### Modo mock

Con `NEXT_PUBLIC_USE_MOCK_API=true` la app responde sin backend, útil para
trabajar solo de UI. La elección real/mock ocurre únicamente en el
`index.ts` de cada `modules/*/api/`.

### Levantar con Docker (pruebas locales)

El frontend se buildea como SPA estática (`output: "export"` → `out/`) y se
sirve con Nginx; `compose.yaml` agrega el proxy `/api` para pruebas.

```bash
docker network create edge          # red compartida con el backend
docker compose up -d --build        # app en http://localhost:8080
docker network connect --alias backend edge gestion-vinculacion-backend
```

- Usar `localhost`, no `127.0.0.1` (Firebase solo autoriza `localhost` por
  defecto).
- Repetir el `docker network connect` cada vez que el contenedor del backend
  se recrea; si no, `/api/*` responde `502`.
