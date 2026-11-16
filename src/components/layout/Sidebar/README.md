# Sidebar — Guía técnica

Documentación completa del sidebar: arquitectura de componentes, arquitectura CSS, la animación de colapsado y las restricciones geométricas que la sostienen.

---

## 1. Vista general de archivos

```
src/components/layout/Sidebar/
├── README.md                     ← este documento
├── Sidebar.tsx                   ← orquestador: estados, layout raíz
├── Sidebar.module.css            ← padre: shell, aside, contenido/iconos compartidos
├── sidebar.config.ts             ← fuente de verdad de menús por rol
├── hooks/
│   └── useSidebarCollapsed.ts    ← estado de colapsado + localStorage
├── SidebarHeader/
│   ├── SidebarHeader.tsx         ← logo (tema claro/oscuro) + botón contraer
│   └── SidebarHeader.module.css
├── SidebarNavLink/
│   ├── SidebarNavLink.tsx        ← enlace individual
│   └── SidebarNavLink.module.css
└── SidebarFooter/
    ├── SidebarFooter.tsx         ← perfil, modal (tema/config/logout)
    └── SidebarFooter.module.css
```

### Árbol de render (`Sidebar.tsx`)

```
<>
├── .sidebar__mobile-toggle > button        (solo <768px: abrir/cerrar drawer)
├── .sidebar__overlay                       (solo móvil y abierto: cierra al clickear)
└── .sidebar__shell
    └── <aside data-collapsed={isCollapsed}
               class="sidebar sidebar--open|sidebar--closed [sidebar--collapsed]">
        ├── .sidebar__scroll                (zona con scroll: header + nav)
        │   ├── <SidebarHeader isCollapsed onToggleCollapse>
        │   └── <nav .sidebar__nav>       ← inline en Sidebar.tsx: skeletons o SidebarNavLink[]
        └── <SidebarFooter isCollapsed>     (fuera del scroll: siempre visible)
```

---

## 2. Estados y datos

| Estado | Origen | Persistencia |
|---|---|---|
| `isCollapsed` | `useSidebarCollapsed()` | `localStorage["sidebar-collapsed"]`, leído en efecto (evita error de hidratación) |
| `isMobileOpen` | `useState` en `Sidebar.tsx` | no; se cierra solo al cambiar de ruta |
| `pathname` | `usePathname()` | — |
| `session/role` | `useAuth()` | menú se filtra por rol (`getMenuItems`); sin sesión → `EMPTY_MENU` + skeletons |

**Modo de expandir**: el botón del header (escritorio) o, en móvil, el drawer.

**Tooltips al contraer**: links y perfil añaden `title={isCollapsed ? nombre : undefined}` — al ocultarse el texto, el nombre queda disponible al hover.

---

## 3. Arquitectura CSS: split en 5 módulos

Originalmente un único `Sidebar.module.css` de ~620 líneas. Se dividió un módulo por componente TSX, con **ownership total**: cada clase base y sus modificadores viven en el mismo archivo.

### Tabla de ownership (quién define qué)

| Módulo | Clases que define |
|---|---|
| `Sidebar.module.css` | `sidebar__shell`, `sidebar`, `sidebar--open/closed/collapsed`, `sidebar__scroll`, **`sidebar__item-content`**, **`sidebar__icon`**, `sidebar__nav`, `sidebar__mobile-toggle`, `sidebar__menu-button`, `sidebar__overlay`, keyframes `sidebar-fade-in` |
| `SidebarHeader.module.css` | `sidebar__header`, `sidebar__brand`, `sidebar__logo`, `sidebar__collapse-button` |
| `SidebarNavLink.module.css` | `sidebar__link` (+`--default/--active`), `sidebar__item-icon` (tamaño + hover) |
| `SidebarFooter.module.css` | `sidebar__footer`, `sidebar__footer-modal`, `sidebar__theme-switch/option`(+`--active`), `sidebar__modal-item`(+`--active`), `sidebar__modal-icon`, `sidebar__profile`(+`--button`), `sidebar__avatar`(+`-skeleton`), `sidebar__profile-info/email/status/role/skeleton-gap` |

### Reglas duras del split

1. **Nunca un selector que nombre dos clases de archivos distintos** (compuesto `.base.modificador` o descendente `.link:hover .icon`).

      - CSS Modules hashea **por archivo**: cada nombre llevaría el hash del módulo que escribe el selector y el elemento el de su módulo → el selector **nunca matchea** y el fallo es silencioso (build y lint pasan). Por eso la base `.sidebar__link` vive en su módulo hijo junto a sus modificadores, y por eso `.sidebar__item-icon` también: su regla hover nombrar link + icono. 

      - **Regla general: el CSS de un módulo solo puede nombrar clases de ese mismo módulo** — las de otros módulos se usan solo por el lado TSX, con el import propio (`baseStyles`/`styles`).

2. **Clases compartidas** (`.sidebar__item-content`, `.sidebar__icon`) se referencian **enteras** desde cualquier archivo — eso sí funciona entre módulos (cada una con el hash de su dueño). Se obtienen con `baseStyles` (import del padre).

3. **Orden de import en cada TSX**: el módulo del padre va **primero**, luego el propio. Fija el orden de inyección del CSS en producción (documentado en `node_modules/next/dist/docs/01-app/01-getting-started/11-css.md`: *"the order of your CSS depends on the order you import styles"*).

4. **Una clase usada en TSX debe estar en el módulo que ese TSX importa.** CSS Modules solo empaqueta los archivos importados: si el import apunta al módulo equivocado, la regla queda **fuera del build** sin error (así aparecía y desaparecía `.sidebar__nav` — el `gap` del menú se perdía).

### Mecanismo de cruce: `data-collapsed`

El `<aside>` lleva `data-collapsed={isCollapsed}`. **Los atributos no se hashean**, así que cualquier módulo hijo puede estilizar sus propias clases según el estado colapsado:

```css
[data-collapsed="true"] .sidebar__link { ... }
```

Se usa en Header, NavLink y Footer. La clase `sidebar--collapsed` sigue existiendo pero solo para reglas **del propio aside** (el ancho).

Orden dentro de cada módulo hijo: **base → modificadores → bloque `[data-collapsed]` al final** (gana empates de especificidad por posición).

---

## 4. Variables CSS y la REGLA DE ORO

Definidas en `.sidebar__shell` (se heredan a todos los descendientes):

| Variable | Valor | Rol |
|---|---|---|
| `--margin-sidebar` | `0.5rem` | margen del shell respecto al viewport |
| `--sidebar-width-expanded` | `16rem` | ancho expandido |
| `--sidebar-padding-x` | `0.5rem` | padding horizontal del aside |
| `--sidebar-icon-size` | `1.25rem` (20px) | iconos de menú |
| **`--sidebar-item-padding-x`** | **`.75rem` (12px)** | **knob**: padding uniforme de los 4 lados de cada item |
| `--sidebar-width-collapsed` | `calc(...)` derivado | ancho colapsado (ver fórmula) |

### La ecuación

```
interior = icono + 2 × padding-x --sidebar-width-collapsed = padding-x × 2 + icono + 2 × --sidebar-padding-x
```

Con `p = .75rem`: `12×2 + 20 + 8×2 = 60px (3.75rem)` → interior `44px`.

Una sola ecuación sostiene **a la vez** las tres propiedades del enfoque:

1. **Círculo perfecto** → alto del link = ancho del link (con `width:100%` el link llena el interior; alto = icono + 2p).

2. **Icono centrado al contraer** → padding igual a izquierda y derecha (`p = (interior − icono)/2`… que es **la misma condición** que la 1).

3. **Icono estacionario** → el mismo padding vale en ambos estados, así la posición X del icono no cambia nunca.

Por eso `--sidebar-width-collapsed` es un `calc` y **no un número fijo**:
cambiar `--sidebar-item-padding-x` mueve el ancho solo y todo sigue cuadrado.

### Consumidores del interior (restricciones al cambiar el padding)

El interior colapsado (= `2p + icono`) también lo consumen header y footer:

| Consumidor | Cuenta | Con `p = .75rem` (interior 44px) |
|---|---|---|
| Botón contraer (header) | icono 20 + padding `.5rem`×2 + margen `.25rem`×2 | 44px — **justo** |
| Avatar del perfil (footer) | avatar 32 + padding `.375rem`×2 | 44px — **justo** |

Si `p` baja de `.75rem`, reduce el `margin-inline` del botón del header (piso: `p ≥ .5rem` con margen 0). Si sube, header y footer sobreviven solos (más interior). Los comentarios en el CSS recuerdan estas cuentas.

---

## 5. Animación de colapsado

### Qué pasa al hacer clic en "contraer"

1. `isCollapsed = true` → el `<aside>` recibe `data-collapsed="true"` y la clase `sidebar--collapsed`.

2. **Texto**: `.sidebar--collapsed .sidebar__item-content > span { display: none }` — desaparece **de golpe** (`display:none`, no `opacity`) y **libera el ancho**. Mismo tratamiento para el texto del perfil (`.sidebar__profile-info` y skeleton) y el logo se encoge vía `flex` + opacidad en el header.

3. **Ancho**: `.sidebar--collapsed { width: var(--sidebar-width-collapsed) }` — sin override de `transition`: hereda `width 300ms cubic-bezier(0.4, 0, 0.2, 1)` de la base, así **ambos estados comparten timing** (sin retardo asimétrico).

4. **Items**: `width: 100%` → su ancho sigue al contenedor animado. El padding **nunca cambia** → alto (44px), gaps (`.sidebar__nav` 0.5rem) e icono (X = 12px) **intactos**.

5. **Expansión**: el texto reaparece instantáneo mientras el ancho todavía es chico; `.sidebar__scroll { overflow-x: hidden }` lo recorta hasta que el ancho lo alcanza.

### Qué se probó y se descartó

| Enfoque | Por qué se descartó |
|---|---|
| `opacity` en el texto | No libera ancho: el item no se contrae de verdad |
| Retardo `70ms` en la transición del ancho | Timing asimétrico entre expandir/contraer; la referencia no lo tiene |
| Cuadrado fijo (`width/height: var(--sidebar-link-size); padding:0; margin auto`) | Destruía el alto del item y hacía saltar el icono |
| Círculo fijo centrado con `margin-inline: auto` | El icono saltaría ~6px al contraer (viola "icono en su lugar") |
| Número fijo en el ancho colapsado | Rompe círculo y centrado en cuanto cambia el padding (la regla de oro) |

### `prefers-reduced-motion`

Los bloques `@media (prefers-reduced-motion: reduce)` apagan `transition` en `.sidebar` y `.sidebar__link`, y `animation` en `.sidebar__overlay`.

---

## 6. Responsive

### Escritorio — `min-width: 768px`

- `.sidebar` `position: sticky` (acompañá al scroll del contenido).

- Todas las reglas de colapsado viven dentro de este media query: **en móvil el estado `isCollapsed` no aplica visualmente** (solo persiste).

- El botón contraer del header es `display: flex` (en móvil `display: none`).

### Móvil — `max-width: 767px`

- `.sidebar` `position: fixed`, alto `100dvh`, sombra lateral.

- Drawer: `translateX(0)` abierto (`--open`) / `translateX(-100%)` + `visibility: hidden` cerrado (`--closed`), con `transition: transform 300ms`.

- Botón hamburguesa `.sidebar__mobile-toggle` (fixed arriba a la izquierda, `z-index: 60`) con icono Menú/X.

- `.sidebar__overlay` (`z-index: 40`, `backdrop-filter: blur`, fade 200ms) cierra el drawer al clickear.

- Navegar a otra ruta cierra el drawer (`useEffect` sobre `pathname`).

- `overscroll-behavior: contain` en la zona de scroll (no filtra el scroll de la página).

### Contenedor

El sidebar vive en `src/app/(dashboard)/layout.module.css`: `.dashboard-layout { display: flex; height: 100vh; overflow: hidden }` — el contenido (`flex: 1; min-width: 0`) se reacomoda solo cuando el ancho del sidebar cambia (esa es la animación de "empuje").

---

## 7. Componentes

### Header (`SidebarHeader`)

- Logo UFRO que cambia según tema (`logo_ufro.png` / `logo_ufro_lt.png`), resolviendo `data-theme` del `<html>` (MutationObserver + media query).

- `.sidebar__brand { flex: 1; min-width: 0; overflow: hidden }` — al contraer se encoge a 0 y el logo queda fuera (más `opacity: 0`).

- Botón contraer: `ChevronsLeft` ⇄ `ChevronsRight`, solo escritorio, `aria-label`/`aria-expanded`/`title`.

### Nav (inline en `Sidebar.tsx`)

- Mientras `!isAuthenticated`: 4 `Skeleton` de `2.5rem` (nunca pinta el menú de un rol equivocado).

- `menuItems.map` → `SidebarNavLink`: **solo enlaces planos** (la agrupación en grupos/submenús se eliminó — ver §10).

- Estado activo: `pathname === item.href`.

- El componente `SidebarNav` se eliminó: todo lo que consumía (`pathname`, `isCollapsed`, `menuItems`, `isLoading`) ya estaba en `Sidebar`, así que el `<nav>` vive directo ahí y su regla `.sidebar__nav` pasó al módulo padre.

### NavLink

- `<Link>` con `sidebar__link` + `--active`/`--default`.

- Contenido: `.sidebar__item-content` (padre) = icono + `<span>` texto.

- Hover: color de texto primario + fondo `--color-surface-focus`; activo: además `font-weight: 700`.

- **Hover del icono**: `transform: scale(1.03)` en 250ms (patrón KPI). `transform` es puramente visual — no toca la caja de layout, así que la REGLA DE ORO sigue vigente (alto 44px, círculo e icono estacionario intactos). Nunca agrandarlo con `width`/`height`: eso sí rompería la ecuación. Su clase `.sidebar__item-icon` vive en **este** módulo porque el selector hover nombrar link + icono (ver §3, regla 1).

### NavGroup (eliminado)

El componente `SidebarNavGroup` (botón de grupo + submenú desplegable con chevron) existió pero nunca se usó: **ningún menú de `sidebar.config.ts` tenía `subItems`**. Se eliminó junto con `useOpenGroups`, `expandIfCollapsed`, los tipos `NavGroupItem`/`isGroup`/`isGroupActive` y las clases `sidebar__item-button`, `sidebar__chevron`, `sidebar__submenu*`.

### Footer (`SidebarFooter`)

- **Sin sesión**: skeleton de avatar + dos líneas.

- **Perfil**: avatar circular con inicial del email; email + rol con ellipsis. `title` = email cuando está contraído.

- **Modal** (click en perfil, cierra con click afuera vía `menuRef`): switch de tema (light/dark/system → escribe `data-theme` y `localStorage["vct.theme"]`, `system` sigue al SO en vivo), link a Configuración y botón Cerrar sesión (hover rojo: `:last-child:hover`).

- **Colapsado**:

  - `.sidebar__profile-info` y skeleton → `display: none` (libera el ancho para que entre el avatar en 44px; `opacity` no lo hacía).

  - El modal no se aplasta: `width: 16rem` fijo + `left: 0.25rem` (desbordado sobre el contenido — por eso `.sidebar` tiene `overflow: visible`).

---

## 8. Accesibilidad

- Botones con `aria-label` + `title` (toggle móvil, contraer, perfil).

- `aria-busy` en `<nav>` durante la carga.

- `:focus-visible` con outline `2px` en botones y links.

- `prefers-reduced-motion` (ver §5).

- Texto alternativo en logo; iconos lucide decorativos junto a texto visible (o `aria-label` cuando el texto está oculto).

---

## 9. Checklist: cómo modificar sin romperlo

**Cambiar el tamaño de los items (padding):**

1. Cambia **solo** `--sidebar-item-padding-x` en `Sidebar.module.css`.

2. El `calc` de `--sidebar-width-collapsed` sigue solo — no lo toques.

3. Revisa las cuentas de header (44px) y footer (44px) si bajás de `.75rem` (ver §4).

**Mover o añadir una clase:**

1. Defínela en el módulo del componente que la usa en TSX (ownership).

2. Si es compartida → en el padre, referenciada **entera** (nunca dentro de un selector compuesto con otra clase hasheada).

3. Si necesitás estilizarla colapsada desde su módulo → usa `[data-collapsed="true"] .clase` al final del archivo.

**Tocar la animación:**

- No metas `opacity` en el texto del nav (no libera ancho).

- No pongas `transition` distinto en `.sidebar--collapsed` (hereda de la base a propósito).

- No toques padding vertical ni gaps en reglas colapsadas.

**Verificación (obligatoria — el fallo es silencioso):**

```bash
npm run lint
npm run typecheck
NEXT_PUBLIC_USE_MOCK_API=false npm run build   # el .env tiene mocks=true
```

Y revisar el CSS de producción (no el de dev):

```bash
cd .next/static/chunks
f=$(grep -l "sidebar__link--active" *.css | head -1)
grep -o 'data-collapsed=true' "$f" | wc -l          # reglas colapsadas presentes
grep -o '[A-Za-z0-9_-]*_sidebar__nav[{,]' "$f"      # cada módulo importado está empaquetado
```

Buscá también que **ningún selector mezcle dos hashes distintos**
(`grep -o '[^{}]*{' $f | grep sidebar`) — eso indica un compuesto cruzado
roto.

> **Nota**: `npm run build` falla con el `.env` actual
> (`NEXT_PUBLIC_USE_MOCK_API=true` + `NODE_ENV=production` → guarda de
> `src/lib/api/config.ts:37`). Preexistente y ajeno al sidebar.

---

## 10. Historial resumido

1. Split de un `Sidebar.module.css` de 620 líneas en 6 módulos (uno por TSX) + limpieza de clases muertas (`sidebar__logout*`, `sidebar__close-button*`, `profile-dot`).

2. Bug cazado por la verificación del build: selectores compuestos entre módulos con hashes distintos → nunca matcheaban. Solución: ownership total de base + modificadores en el mismo archivo.

3. Mecanismo `data-collapsed` para reglas colapsadas que cruzan archivos.

4. Réplica de la animación de la referencia: `display:none` para el texto, transición única de `width 300ms`, sin cuadrado fijo.

5. Variables geométricas + **regla de oro** (padding knob → ancho derivado por `calc`) para poder cambiar el tamaño del item sin romper círculo, centrado ni proporciones; ajustes de fit en header y footer.

6. Corrección: `SidebarNav.tsx` importaba el módulo padre y dejaba `.sidebar__nav` fuera del build (gap del menú perdido).

7. **Eliminación de la agrupación**: ningún menú usaba `subItems`, así que se quitaron `SidebarNavGroup`, `useOpenGroups`, `expandIfCollapsed`, `NavGroupItem`/`isGroup`/`isGroupActive` y las clases `sidebar__item-button`, `sidebar__chevron`, `sidebar__submenu*`. El menú quedó 100 % enlaces planos (5 módulos CSS).

8. **Hover del icono**: `.sidebar__item-icon` se movió del padre a `SidebarNavLink.module.css` (hoy su único consumidor) para poder escribir `.sidebar__link:hover .sidebar__item-icon` con el mismo hash a ambos lados. Escala `scale(1.03)`/250ms — visual, sin efecto en layout.

9. **Eliminación de `SidebarNav`**: su única función (iterar `menuItems` y pintar skeletons) se movió inline a `Sidebar.tsx`, que ya tenía todos los datos; `.sidebar__nav` pasó al módulo padre (4 módulos CSS).
