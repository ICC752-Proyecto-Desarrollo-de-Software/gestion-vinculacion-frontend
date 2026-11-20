# Módulo `reports` — Informes y Liquidación de Pagos

Vista del coordinador en `/informes` para consultar, por mes/año, cuántas horas y
cuánto corresponde liquidar a cada laborante con asistencia confirmada.

## Ruta y acceso

- Ruta: `/informes` (`src/app/(dashboard)/(coordinador)/informes/page.tsx`).
- Entrada propia en el sidebar: **Informes**.
- Protegida por el `RoleGuard` del route group `(coordinador)` (solo
  coordinadores).

## Contrato del backend

```http
GET /api/reports/payments?month=9&year=2026
GET /api/reports/payments/export?month=9&year=2026&export_type=sbl
GET /api/student-staff/
Authorization: Bearer <Firebase ID token>
Rol: coordinador
```

- `GET /reports/payments` devuelve `PaymentReportPreviewResponse`: totales del
  periodo (`total_staff`, `total_hours`, `total_payment_clp`) y `items` con una
  fila por laborante y sus `activities`.
- Los totales y montos vienen calculados por el backend. El frontend **no** los
  recalcula: solo los formatea.
- El reporte no trae `staff_rut`. Se obtiene con una única petición a
  `/student-staff/` (sin filtro de estado) y se cruza por `id_staff`.
- `GET /reports/payments/export?export_type=sbl` responde un XLSX binario con
  `Content-Disposition`. La descarga se hace con `requestFile`, nunca con
  `window.open` ni `<a href>` (no envían el token).
- `export_type=daily` queda disponible en el contrato para una iteración futura.

Los DTOs viven en `api/reports.dto.ts` y **no** se importan desde componentes.
La conversión está en `api/reports.mapper.ts`.

## Arquitectura

```text
src/modules/reports/
├── api/                 DTOs, mapper, HTTP real, mock y selector USE_MOCK
├── components/          InformesView, PeriodSelector, ReportSummary,
│                        PaymentReportTable y ExportButton
├── hooks/               usePaymentReport, useStaffDirectory, usePaymentExport
├── lib/                 Formatos chilenos, RUT, CSV y descarga de Blobs
├── types/               Tipos de dominio
└── README.md
```

- `api/index.ts` decide entre `reportsHttpApi` y el mock según
  `NEXT_PUBLIC_USE_MOCK_API`.
- `InformesView` carga en paralelo el reporte y el directorio de laborantes;
  no hay una petición por laborante.
- En escritorio usa un grid 2:1: resumen y tabla quedan en la columna principal,
  mientras las descargas viven en un sidebar derecho persistente. Desde 1280px
  el grid pasa a dos columnas; en pantallas menores apila el sidebar debajo del
  reporte.
- Al cambiar de periodo se aborta la petición anterior con `AbortController`.
- Si falla el directorio de laborantes, la tabla sigue visible con RUT `—` y un
  aviso no bloqueante.
- El CSV se genera en el frontend desde las mismas filas que pinta la tabla. El
  Excel SBL es la descarga oficial de Finanzas y queda como acción secundaria.

## Formatos

- RUT: normalizado con puntos y guion (`12.345.678-9`, `15.432.109-K`).
- Horas: coma decimal y hasta dos decimales (`5,5 h`, `0 h`).
- Monto: CLP sin decimales (`$55.000`) con `Intl.NumberFormat("es-CL")`.
- CSV: separador `;`, UTF-8 con BOM, nombre `liquidacion_YYYY_MM.csv`.
- Excel: nombre tomado de `Content-Disposition`; fallback
  `planilla_sbl_YYYY_MM.xlsx`.

## Modo mock

Con `NEXT_PUBLIC_USE_MOCK_API=true` el módulo usa `api/reports.mock.ts`:

- Cualquier periodo distinto de febrero: 3 laborantes y 5 actividades.
- Febrero: periodo vacío.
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
- No hay endpoint de periodos con datos; el selector permite meses vacíos.
- El Excel SBL no incluye horas ni RUT separado, por eso el CSV es la
  exportación que coincide con la tabla.

## Verificación

```bash
npm run lint
npm run typecheck
npm run build
```

No hay runner de tests. Verificación manual:

1. Abrir `/informes` y confirmar que carga el mes actual.
2. Cambiar mes/año y verificar que se recarga; los meses futuros están
   deshabilitados en el año actual.
3. Comparar los totales del resumen con la tabla.
4. Expandir/contraer el detalle de un laborante con el teclado.
5. Descargar el CSV y abrirlo en Excel (acentos y columnas correctas).
6. Descargar el Excel SBL y revisar el nombre del archivo.
7. Probar febrero (vacío), `force-403`, `force-500` y `force-empty`.
8. Simular el fallo del directorio de laborantes: la tabla debe seguir visible
   con RUT `—`.
