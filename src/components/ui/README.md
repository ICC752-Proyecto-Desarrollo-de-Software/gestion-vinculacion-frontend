# Componentes UI — `SideSheet` y `SheetStack`

Guía de los side sheets apilables: geometría, secuencia de animación, backdrops
y cómo retocar el timing sin romper la sincronía.

- `SideSheet/` — panel modal anclado al borde derecho. Es un wrapper fino del
  `Modal` (ciclo de vida del `<dialog>`, foco, Escape, cierre por backdrop,
  bloqueo de scroll, estructura header/body/footer). Aquí solo: posición,
  aspecto y **comportamiento de pila**.
- `SheetStack/` — pila genérica: `push`/`pop`/`isShifted` + el wrapper que
  marca la hoja de arriba y apaga su backdrop.

Consumidor real hoy: `activities` (hoja base `ActivityDetailSheet`, encima
`LaboranteSheet` vía `useStaffProfileSheet`). Ver
`src/modules/activities/README.md` § «Ver el perfil de un laborante».

---

## 1. Geometría de la pila

Todo vive en `SideSheet.module.css`, regla `.side-sheet`:

| Elemento | Valor | Dónde |
|---|---|---|
| Margen por defecto de la hoja | `8px` (`inset: .5rem …`) | `inset` (1.er valor de `right`) |
| Canto visible de la hoja base empujada | `8px` (borde izquierdo cae en `right: .5rem`) | `.side-sheet--pushed { transform: translateX(100%) }` |
| Hueco entre hojas | `--sheet-stack-gap: 1rem` (16px) | token en `.side-sheet`; el `inset` de la hoja de arriba lo suma al margen |
| Ancho máximo | `min(560px, calc(100vw - 24px - var(--sheet-stack-gap)))` | `width` — sin restar el gap, en pantallas < 584px la hoja de arriba quedaría pegada al borde izquierdo |

`--sheet-stack-top` (puesta por `SheetStack` en el wrapper de la hoja de
arriba, hereda hasta el `<dialog>`) actúa de **gate**:

- `1` → la hoja es la de arriba: `inset` le añade el gap y el keyframe
  `side-sheet-settle` la desplaza.
- `0` / ausente → las reglas se anulan solas (`0 × … = 0`), sin necesidad de
  tocar `SheetStack` para la geometría.

## 2. Secuencia de apertura (dos tiempos, total 500ms)

```
0ms ──────────── 250ms ──────────── 500ms
    ENTRADA            DESPLAZAMIENTO (las dos en bloque)
 hoja 2 aparece        hoja 1 → borde derecho (canto de 8px)
 a su izquierda,       hoja 2 → su sitio (margen --sheet-stack-gap)
 ya con el gap
```

1. **0–250ms** — la hoja 1 **no se mueve**. La hoja 2 aparece a su izquierda
   **ya con el hueco** `--sheet-stack-gap` entre ambas (keyframes
   `side-sheet-slide`, fade + desliz de 24px). El `translate` de
   `side-sheet-settle` con `backwards` la mantiene retrocedida durante la
   espera.
2. **250–500ms** — las dos se mueven a la derecha **a la vez**, misma
   duración y misma curva → avanzan en bloque y el hueco se mantiene
   constante en `--sheet-stack-gap` (no se abre ni se cierra a mitad de
   camino).
3. **500ms** — estado final: hoja 1 deja ver solo su canto izquierdo de 8px
   en el borde derecho; hoja 2 en su posición (`inset` con gap).

Al cerrar la hoja superior, `SheetStack` quita la clase
`side-sheet--pushed` → la hoja 1 vuelve con la transición y **sin delay** (el
delay se lee del estilo post-cambio, que ya no la tiene).

### Por qué `translate` y no `transform` ni `right`

Las tres animaciones quedan en **propiedades disjuntas**, sin pisarse:

| Fase | Propiedad | Tipo |
|---|---|---|
| Entrada de la hoja 2 | `opacity` + `transform` | animación (`side-sheet-slide`) |
| Empuje de la hoja 1 | `transform` | transición (`.side-sheet--pushed`) |
| Desplazamiento de la hoja 2 | `translate` (propiedad individual) | animación (`side-sheet-settle`) |

Además `translate` es de compositor: el recorrido de ~544px no cuesta layout
por frame (que costaría animar `right`).

**Requisito**: propiedades individuales de transformación — Chrome 104+,
Safari 14.1+, Firefox 72+. Fallback si hubiera que soportar algo anterior:
animar `right` con `--sheet-stack-gap` (misma geometría, coste de layout).

## 3. Backdrops: quién oscurece qué

Regla: **un solo dim**, y nunca sobre las hojas.

| Hoja | `::backdrop` | Por qué |
|---|---|---|
| Base (la que abrió primero) | `rgba(0,0,0,.3)` — atenúa la página | Está por debajo de ella y de todas las apiladas → atenúa el fondo pero no las hojas |
| Apiladas (las que entran por `SheetStack`) | `transparent` | Si no, su backdrop caería **encima** de la hoja de abajo y la dejaría atenuada |

El transparente lo aplica `.stack-entry .side-sheet::backdrop`, con la clase
`stack-entry` que `SheetStack` pone en **todos** sus wrappers (importada del
módulo CSS de `SideSheet`). Vale para pilas de 3+: la de abajo atenúa, las
demás van transparentes.

## 4. Timing — guía de ajuste

Fuentes de verdad: `animation` de `.side-sheet` (l.53-55) y `transition` /
`transition-delay` de `.side-sheet` y `.side-sheet--pushed` (l.119-131).

### Knobs

| Qué | Dónde | Actual |
|---|---|---|
| Duración de la **entrada** | `animation`, 1.ª línea: `side-sheet-slide 250ms ease-out` | `250ms` |
| Easing de la entrada | ídem: `ease-out` | `ease-out` |
| Distancia del desliz de entrada | `@keyframes side-sheet-slide`: `translateX(24px)` | `24px` |
| **Espera** antes de mover (hoja 2) | `animation`, 2.ª línea: `side-sheet-settle 250ms 250ms …` → **2.º número** | `250ms` |
| **Espera** (hoja 1, debe coincidir) | `.side-sheet--pushed`: `transition-delay` | `250ms` |
| Duración del **desplazamiento** (hoja 2) | `animation`, 2.ª línea → **1.er número** | `250ms` |
| Duración del **desplazamiento** (hoja 1) | `.side-sheet` → `transition: transform …` | `250ms` |
| Easing del desplazamiento | **3 sitios**: `animation`, `transition: transform`, `transition: right` | `cubic-bezier(0.22, 0.61, 0.36, 1)` |
| Hueco entre hojas | `--sheet-stack-gap` en `.side-sheet` | `1rem` |

### Invariantes — no romper

1. **Espera = duración de la entrada.** Los dos `250ms` (delay del settle y
   `transition-delay` de `--pushed`) deben ser iguales e iguales al de la
   entrada, para que la fase 2 arranque justo cuando la hoja 2 termina de
   aparecer. Para una **pausa** extra: `espera = entrada + pausa` en ambos
   sitios.
2. **Desplazamiento idéntico en los 3 sitios** (duración + easing). Si la
   hoja 1 va a 400ms y la 2 a 500ms, el hueco se abre y se cierra a mitad de
   camino (ya pasó con `ease-out` vs `cubic-bezier`).
3. `transition-delay` va en `.side-sheet--pushed`, **después** del `transition`
   shorthand de `.side-sheet` (que lo resetea a 0). Al quitar la clase el
   delay desaparece → el cierre es sin espera.
4. `@keyframes` no llevan duración (son %): todo el tiempo está en
   `animation-duration` / `animation-delay`.
5. Los números están duplicados en los comentarios del CSS: si cambias uno,
   actualízalos todos (grep `250ms`).

### Ejemplo

Entrada 200ms, pausa 100ms, desplazamiento 300ms → total 600ms:

```css
animation:
  side-sheet-slide 200ms ease-out,
  side-sheet-settle 300ms 300ms cubic-bezier(0.22, 0.61, 0.36, 1) backwards;
/* y en los otros 3 sitios: */
transition: transform 300ms cubic-bezier(0.22, 0.61, 0.36, 1),
            right 300ms cubic-bezier(0.22, 0.61, 0.36, 1);
transition-delay: 300ms;   /* en .side-sheet--pushed */
```

## 5. `prefers-reduced-motion`

En el media query final del CSS:

- `transition: none` → la fase 2 salta al estado final.
- `animation-name: side-sheet-slide` → se descarta `side-sheet-settle`.

Es decir: la hoja aparece con su entrada normal y la pila va directo al estado
final. No hay nada que ajustar ahí al retocar timings.

## 6. Checklist: cómo agregar una hoja a la pila

1. El componente debe basarse en `SideSheet` y aceptar la prop `shifted`.
2. Abrir con `useSheetStack().push({ key, node })` (misma `key` reemplaza, no
   apila dos).
3. La hoja base consulta `isShifted("su-key-constante")` y lo pasa como
   `shifted`.
4. Para «Volver»: pasar `onBack` + `backLabel` a `SideSheet` (reemplaza el ×).
5. Con `depth = 0` no cambia nada: cada hoja vive donde siempre y abre/cierra
   por su propio estado.
