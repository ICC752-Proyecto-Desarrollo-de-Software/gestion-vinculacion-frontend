# Layout del dashboard — diseño responsivo

Cómo se mantiene la proporción entre sidebar, contenido principal y columnas
laterales al cambiar la resolución de pantalla o el zoom del navegador
(`Ctrl` + `-` / `Ctrl` + `+`).

## Principio rector

**Ninguna dimensión de layout que deba crecer con la pantalla usa ancho
fijo.** Esas dimensiones se expresan en unidades relativas:

| Unidad | Escala con viewport | Uso en este proyecto |
| --- | --- | --- |
| `vw` | sí | ancho del sidebar (`clamp(13rem, 16.5vw, 22rem)`) |
| `fr` | sí | track principal de grids (`minmax(0, 1fr)`) |
| `%` | sí | widget MiniCalendar (`max-width: 100%`) |
| `rem` fijo | **no** | columna lateral (`22rem`), tipografía, paddings, rail colapsado |

Excepción deliberada: **la columna lateral** de los grids del dashboard
(§2) tiene ancho fijo en `rem` por requisito — al hacer zoom-out o colapsar
el sidebar solo debe redimensionarse el `main`, la lateral se mantiene.

Por qué importa con el zoom: `Ctrl+-` aumenta el ancho del viewport en
*píxeles CSS*. Las unidades `vw`/`%`/`fr` crecen con él y la proporción se
conserva; un `16rem` fijo no crece, así que el sidebar se encoge
**relativamente** respecto al contenido.

La tipografía queda en `rem` fijo a propósito: el texto no debe encogerse
ni agrandarse con la resolución (legibilidad > simetría visual). El zoom del
navegador sigue siendo el mecanismo para escalar texto.

## 1. Shell: sidebar ↔ contenido principal

```
┌────────────┬──────────────────────────────┐
│  Sidebar   │  dashboard-layout__content   │
│  clamp()   │  flex: 1 1 0%                │
│  13–22rem  │  (absorbe todo el crecimiento)│
└────────────┴──────────────────────────────┘
```

- `Sidebar.module.css` → `--sidebar-width-expanded: clamp(13rem, 16.5vw, 22rem)`.
  El `clamp` da proporción estable en el rango medio y toques seguros en los
  extremos (nunca < 13rem ni > 22rem).
- `(dashboard)/layout.module.css` → `.dashboard-layout__content` con
  `flex: 1 1 0%` y `min-width: 0`: el contenido toma todo el espacio
  restante y puede encoger sin desbordar.
- **Rail colapsado** (`--sidebar-width-collapsed`) queda en `rem` fijo:
  es una tira de iconos de ~60px; escalarla con el viewport solo la
  haría ridícula en pantallas grandes.
- **Drawer móvil** (`max-width: 767px`): ancho fijo `16rem`, es un overlay
  sobre el contenido — aquí la proporción no aplica.

## 2. Grid de columnas del dashboard

Dashboards (`LaboranteDashboard`, `CoordinadorDashboard`) e `InformesView`
comparten el mismo patrón:

```css
.dashboard__grid, .contentGrid { grid-template-columns: 1fr; }  /* apilado < 1280px */

@media (min-width: 1280px) {
  .dashboard__grid,      /* dashboards */
  .contentGrid {         /* Informes */
    grid-template-columns: minmax(0, 1fr) 22rem;  /* main flexible, side fijo */
  }
}
```

- `1fr 22rem` = **solo el main crece**: al hacer zoom-out, colapsar el
  sidebar o abrir una pantalla ancha, el track principal absorbe todo el
  espacio y la columna lateral (MiniCalendar, descargas de Informes) se
  mantiene en `22rem` (352px CSS) constantes.
- `22rem` es el compromiso para el breakpoint mínimo: a 1280px el main
  queda en ~620px (casi igual que con el viejo `2fr 1fr`) y a 1920px gana
  ~140px sobre el valor anterior.
- `minmax(0, …)` en el track principal: evita que el contenido con
  `min-width` intrínseco rompa el track y desborde.
- **Prohibido** `max-width` propio en `.dashboard__sidebar` / `.sidebar` y
  en `MiniCalendar`: el ancho lo define el track del grid; un tope
  adicional en el hijo duplica la regla y complica el cálculo.
- El ancho máximo de lectura **no** se acota aquí: lo define el cap global
  del layout (ver §4). Las páginas no declaran su propio cap.

## 3. Puntos de quiebre

| Breakpoint | Comportamiento |
| --- | --- |
| `< 768px` | sidebar → drawer fixed; grids apilados (`1fr`) |
| `768–1279px` | sidebar visible con ancho fluido; grids siguen apilados |
| `≥ 1280px` | grid `1fr 22rem` activo (main flexible, lateral fija) |

Los breakpoints no escalan con zoom-out más allá de lo que el navegador
reporta en CSS px — es el comportamiento esperado.

## 4. Cap global de ancho (todas las páginas)

Fuente única en `(dashboard)/layout.module.css`, aplicada a
`.dashboard-layout__main`:

```css
--content-max-width: 1500px;
padding-block: 2.5rem 2rem;
padding-inline: max(2rem, calc((100% - var(--content-max-width)) / 2));
```

**Mecanismo: `padding-inline` centrado, no `max-width`.** `<main>` es el
contenedor de scroll (`overflow-y: auto`); un `max-width` con
`margin-inline: auto` desplazaría la barra de scroll al centro en
ultrawide, dejando hueco muerto a su derecha. Con padding, `<main>` sigue
a ancho completo (scroll pegado al borde) y el contenido queda centrado y
capado. Cero cambios de TSX.

| Área útil | Padding resuelto | Contenido |
| --- | --- | --- |
| ≤ 1564px | `2rem` | ocupa todo (sin cambio vs. antes) |
| \> 1564px | crece | exactamente 1500px, centrado |

1564 = 1500 + 2×2rem; por debajo `max()` elige el mínimo. En 1280 / 1440
/ 1920 el resultado es idéntico al padding anterior — cambio cero.

Propiedades:

- **Footer y avisos de páginas** (notices, errores de calendario) son
  hijos de `<main>` → se capan y alinean solos con el contenido. Todos los
  avisos incluyen un botón × para cerrarlos (el × del toast de Informes se
  habilita con `pointer-events: auto` porque su contenedor no intercepta clics).
- **Media queries móviles** (`padding: 1.25rem` / `1rem`) van después en
  el archivo → siguen ganando por orden. En móvil el cap no aplica.
- **Páginas con cap interno menor** (attendance 1000px e invitaciones 600px)
  no cambian: su cap está por debajo de 1500px.
- **Informes** usa el mismo cap global y presenta su contenido en el grid
  `1fr 22rem`; las acciones de descarga viven en el sidebar derecho
  (ancho fijo) desde 1280px.
- **Modales / side sheets** (`position: fixed`) no les afecta el padding.

Calendario usa el **mismo cap** que el resto (sin excepción): mes ≈ 214px
por celda a 1500px ≈ 205px a 1920px — regresión nula. Si en QA visual
quedara apretado, mecanismo de reserva: atributo `data-content="wide"` en
la raíz de la página + `:has()` en el layout para subir
`--content-max-width` (documentado en `PLAN_CAP.md`, no implementado).

## Checklist al tocar anchos

1. ¿La dimensión debe crecer con la pantalla? → `vw` / `fr` / `%` + `clamp()`.
   Excepción: la columna lateral del grid (§2) es fija a propósito.
2. ¿Es tipografía o espacio vertical? → déjalo en `rem`.
3. ¿Es una tira de iconos / control minúsculo? → `rem` fijo OK.
4. ¿Estás agregando `max-width` a una columna de grid? → el ancho de la
   lateral lo define el track del grid (`22rem`); no lo dupliques en el hijo.
5. ¿Estás agregando `max-width` a una página para limitar su ancho de
   lectura? → no: usa el cap global (`--content-max-width` en
   `layout.module.css`). Solo se permite un cap interno menor para
   tablas/formularios ya existentes.
6. ¿La página se ve distinto a las demás en ultrawide? → falta que herede
   el cap global; revisa `(dashboard)/layout.module.css`.
7. Verificar en 1280 / 1920 / 2560 px y con zoom al 80% / 125%.
