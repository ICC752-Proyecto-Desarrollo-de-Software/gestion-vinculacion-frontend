# Módulo `reports` — Informes y Liquidación de Pagos

Vista del coordinador en `/informes` para consultar, por un rango de fechas
(últimos 30/60/90 días o rango personalizado), cuántas horas y cuánto corresponde
liquidar a cada laborante con asistencia confirmada.

## Ruta y acceso

- Ruta: `/informes` (`src/app/(dashboard)/(coordinador)/informes/page.tsx`).
- Entrada propia en el sidebar: **Informes**.
- Protegida por el `RoleGuard` del route group `(coordinador)` (solo
  coordinadores).

## Contrato del backend

```http
GET /api/reports/payments?month=9&year=2026&start_date=2026-10-22&end_date=2026-11-20
GET /api/reports/payments/export?month=9&year=2026&export_type=sbl
GET /api/student-staff/
Authorization: Bearer <Firebase ID token>
Rol: coordinador
```

- `GET /reports/payments` devuelve `PaymentReportPreviewResponse`: totales del
  periodo (`total_staff`, `total_hours`, `total_payment_clp`) y `items` con una
  fila por laborante y sus `activities`.
- El filtro se define con `start_date`/`end_date` (`YYYY-MM-DD`, ambos o ninguno,
  `start ≤ end`). Sin ellas el backend usa el mes completo de `month`/`year`.
- `month`/`year` son solo la etiqueta contable que envía el frontend: el backend
  los ecoa en la respuesta y los usa en el export (nombre del archivo y columna
  "Nº MES PAGO"). **No limitan el rango**: puede cruzar meses.
- La respuesta trae `start_date`/`end_date` efectivos; la UI los usa como fuente
  de verdad para pintar el rango consultado.
- El límite de 366 días por rango lo valida **solo el frontend**
  (`validateRange` en `lib/reports.ts`); el backend no lo impone.
- Los totales y montos vienen calculados por el backend. El frontend **no** los
  recalcula: solo los formatea.
- El reporte no trae `staff_rut`. Se obtiene con una única petición a
  `/student-staff/` (sin filtro de estado) y se cruza por `id_staff`.
- `GET /reports/payments/export` sigue siendo **mensual**: para un rango que
  cruza varios meses el frontend descarga un XLSX por mes cubierto (mes completo,
  sin `start_date`/`end_date`). La descarga se hace con `requestFile`, nunca con
  `window.open` ni `<a href>` (no envían el token).
- `export_type=daily` queda disponible en el contrato para una iteración futura.

Los DTOs viven en `api/reports.dto.ts` y **no** se importan desde componentes.
La conversión está en `api/reports.mapper.ts`.

## Arquitectura

```text
src/modules/reports/
├── api/                 DTOs, mapper, HTTP real, mock y selector USE_MOCK
├── components/          InformesView, RangeFilter, ReportSummary,
│                        PaymentReportTable y ExportButton
├── hooks/               usePaymentReport, useStaffDirectory, usePaymentExport
├── lib/                 Formatos chilenos, RUT, CSV y descarga de Blobs
├── types/               Tipos de dominio
└── README.md
```

- `api/index.ts` decide entre `reportsHttpApi` y el mock según
  `NEXT_PUBLIC_USE_MOCK_API`.
- El filtro vive en `RangeFilter`: presets de últimos 30/60/90 días + rango
  personalizado con dos `<input type="date">` nativos. Editar una fecha cambia el
  preset a `custom`. El estado es local de `InformesView` (no usa el
  `DateFilterProvider` del Dashboard) y el rango por defecto se resuelve en un
  `useEffect` para no diferir del HTML del servidor.
- `InformesView` carga en paralelo el reporte y el directorio de laborantes;
  no hay una petición por laborante.
- En escritorio usa un grid 2:1: resumen y tabla quedan en la columna principal,
  mientras las descargas viven en un sidebar derecho persistente. Desde 1280px
  el grid pasa a dos columnas; en pantallas menores apila el sidebar debajo del
  reporte.
- Al cambiar de rango se aborta la petición anterior con `AbortController`.
- Si falla el directorio de laborantes, la tabla sigue visible con RUT `—` y un
  aviso no bloqueante.
- El CSV se genera en el frontend desde las mismas filas que pinta la tabla y
  cubre el rango completo. El Excel SBL es la descarga oficial de Finanzas: se
  pide un archivo por mes que cruza el rango (mes completo) y se descargan en
  secuencia.
- El aviso de éxito de exportación se oculta solo a los5 s
  (`SUCCESS_FEEDBACK_MS` en `usePaymentExport`); los errores persisten hasta
  cambiar de rango o reintentar.
- Todos los avisos de la sección incluyen un botón **×** para descartarlos:
  el toast de éxito, el feedback del `ExportButton` y el aviso del directorio
  RUT (al cerrarlo desaparece también el botón «Reintentar RUT»).

## Formatos

- RUT: normalizado con puntos y guion (`12.345.678-9`, `15.432.109-K`).
- Horas: coma decimal y hasta dos decimales (`5,5 h`, `0 h`).
- Monto: CLP sin decimales (`$55.000`) con `Intl.NumberFormat("es-CL")`.
- CSV: separador `;`, UTF-8 con BOM, nombre `liquidacion_YYYY_MM_DD_a_YYYY_MM_DD.csv`.
- Excel: nombre tomado de `Content-Disposition`; fallback
  `planilla_sbl_YYYY_MM.xlsx` (uno por mes del rango).

## Modo mock

Con `NEXT_PUBLIC_USE_MOCK_API=true` el módulo usa `api/reports.mock.ts`:

- Cualquier rango distinto de febrero: 3 laborantes y 5 actividades repartidas
  dentro del rango (las fechas respetan el filtro elegido).
- Rangos contenidos en febrero: periodo vacío.
- Los `id_staff` coinciden con `student-staff.mock.ts`, así el cruce de RUT
  funciona sin backend.
- La exportación SBL devuelve un `Blob` descargable con nombre `.xlsx`.

Errores forzables desde la consola:

```js
localStorage.setItem("vct.mock.reports.force-403", "true");
localStorage.setItem("vct.mock.reports.force-500", "true");
localStorage.setItem("vct.mock.reports.force-empty", "true");
```

Quitar la clave (o ponerla en `"false"`) desactiva el error.

## Limitaciones conocidas

- El backend no filtra actividades canceladas con asistencia marcada.
- Las horas son la duración de la actividad, no horas reales/editables.
- El reporte es global: todos los coordinadores ven el mismo consolidado.
- No hay endpoint de periodos con datos; el filtro permite rangos vacíos.
- El límite de 366 días existe solo en el frontend: el backend acepta rangos
  de cualquier duración si alguien lo invoca directamente.
- El Excel SBL no incluye horas ni RUT separado, por eso el CSV es la
  exportación que coincide con la tabla.
- Un rango que cruza varios meses genera varias descargas de Excel; el navegador
  puede pedir permiso para descargar archivos múltiples.

## Verificación

```bash
npm run lint
npm run typecheck
npm run build
```

No hay runner de tests. Verificación manual:

1. Abrir `/informes` y confirmar que carga los últimos 30 días.
2. Cambiar entre los presets 30/60/90 días y verificar que se recarga con el
   rango correcto.
3. Elegir "Rango personalizado", poner `start > end` y ver el mensaje de error
   (sin consulta); probar también un rango de más de 366 días.
4. Comparar los totales del resumen con la tabla.
5. Expandir/contraer el detalle de un laborante con el teclado.
6. Descargar el CSV y abrirlo en Excel (acentos y columnas correctas; el nombre
   refleja el rango).
7. Descargar el Excel SBL: con un rango en un solo mes baja 1 archivo; si cruza
   meses, baja un archivo por mes.
8. Probar febrero (vacío), `force-403`, `force-500` y `force-empty`.
9. Simular el fallo del directorio de laborantes: la tabla debe seguir visible
   con RUT `—`.
