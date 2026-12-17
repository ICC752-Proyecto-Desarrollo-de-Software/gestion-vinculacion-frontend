"use client";

/**
 * Card "Horario académico" del dashboard del laborante.
 *
 * Muestra los bloques de clase del periodo vigente (año + semestre actuales).
 * Los datos llegan por props desde `LaboranteDashboard`, que es quien consulta
 * `useMyAvailability` → `GET /student-staff/availability` (una sola vez para
 * toda la página; el card de comentario comparte la misma respuesta).
 *
 * La tabla usa la grilla fija UFRO (bloques 1º–10º + almuerzo): cada bloque
 * recibido se coloca en la fila cuyo rango contiene su hora de inicio. Los
 * bloques que no caen en ningún rango oficial se agregan como filas extra
 * al final (ordenadas por hora) para no perder datos silenciosamente.
 *
 * El backend no expone la sala, así que la celda muestra solo código y
 * nombre de la asignatura.
 */

import { useMemo } from "react";
import type {
  AcademicScheduleResponse,
  ClassBlock,
} from "@/modules/student-staff/types/schedule";
import { Upload } from "lucide-react";
import styles from "./AcademicSchedule.module.css";
import shared from "@/styles/shared.module.css";

/** Columnas de la grilla: lun–sáb (ISO 8601: 1=Lun … 7=Dom; dom no tiene columna). */
const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

/** Grilla fija UFRO: bloques horarios oficiales (1º–10º) + almuerzo. */
const GRID_ROWS = [
  { label: "1º", start: "08:30", end: "09:30" },
  { label: "2º", start: "09:40", end: "10:40" },
  { label: "3º", start: "10:50", end: "11:50" },
  { label: "4º", start: "12:00", end: "13:00" },
  { label: "Alm.", start: "13:10", end: "14:10" },
  { label: "5º", start: "14:30", end: "15:30" },
  { label: "6º", start: "15:40", end: "16:40" },
  { label: "7º", start: "16:50", end: "17:50" },
  { label: "8º", start: "18:00", end: "19:00" },
  { label: "9º", start: "19:10", end: "20:10" },
  { label: "10º", start: "20:20", end: "21:20" },
];

/** `"HH:MM:SS"` o `"HH:MM"` → minutos desde medianoche (para comparar rangos). */
function toMinutes(time: string): number {
  const [h = "0", m = "0"] = time.split(":");
  return Number(h) * 60 + Number(m);
}

/** `"08:30:00"` → `"08:30"` (formato de las filas del diseño). */
function toHHMM(time: string): string {
  return time.slice(0, 5);
}

/** `"08:30"` + `"09:30"` → `"08:30\n09:30"` (el CSS usa `white-space: pre-line`). */
function formatRange(start: string, end: string): string {
  return `${start}\n${end}`;
}

/** Fila de la tabla: rango horario + bloques por día de la semana. */
type GridRow = {
  label: string;
  start: string;
  end: string;
  /** weekday ISO (1=Lun…6=Sáb) → bloques de esa celda. */
  cells: Map<number, ClassBlock[]>;
};

function addToCell(cells: Map<number, ClassBlock[]>, block: ClassBlock): void {
  const list = cells.get(block.block_weekday);
  if (list) list.push(block);
  else cells.set(block.block_weekday, [block]);
}

/**
 * Reparte los bloques del backend sobre la grilla fija.
 *
 * - Bloque cuya hora de inicio cae dentro de `[rowStart, rowEnd)` → esa fila.
 * - Resto (fuera de los rangos oficiales) → filas extra agrupadas por
 *   rango horario, ordenadas al final por hora de inicio.
 * - Domingo (`block_weekday === 7`): descartado, la grilla llega a sábado.
 */
function buildRows(blocks: ClassBlock[]): GridRow[] {
  const rows: GridRow[] = GRID_ROWS.map((r) => ({ ...r, cells: new Map() }));
  const extraByKey = new Map<string, GridRow>();

  for (const block of blocks) {
    if (block.block_weekday < 1 || block.block_weekday > 6) continue;

    const start = toHHMM(block.block_start_time);
    const end = toHHMM(block.block_end_time);
    const startMin = toMinutes(block.block_start_time);

    let target = rows.find(
      (r) => startMin >= toMinutes(r.start) && startMin < toMinutes(r.end),
    );
    if (!target) {
      // Bloque fuera de la grilla oficial: fila extra por rango horario.
      const key = `${start}-${end}`;
      target = extraByKey.get(key);
      if (!target) {
        target = { label: "", start, end, cells: new Map() };
        extraByKey.set(key, target);
      }
    }
    addToCell(target.cells, block);
  }

  const extras = [...extraByKey.values()].sort(
    (a, b) => toMinutes(a.start) - toMinutes(b.start),
  );
  return [...rows, ...extras];
}

/** Props del card: el horario lo carga el dashboard (fuente única). */
interface AcademicScheduleProps {
  /** Horario del periodo vigente; `null` si aún no existe o hubo error. */
  schedule: AcademicScheduleResponse | null;
  /** `true` mientras la consulta está en vuelo. */
  loading: boolean;
  /** Mensaje de fallo; `null` si no hubo errores (ni 404). */
  error: string | null;
  /** Repite la consulta del periodo actual (botón "Reintentar" del error). */
  onRefresh: () => void;
  /** Abre el modal para subir una nueva planilla (botón "Actualizar"). */
  onUpdateClick: () => void;
}

export default function AcademicSchedule({
  schedule,
  loading,
  error,
  onRefresh,
  onUpdateClick,
}: AcademicScheduleProps) {
  const rows = useMemo(
    () => (schedule ? buildRows(schedule.class_blocks) : []),
    [schedule],
  );


  return (
    <div className={`${shared["card"]} ${styles["academic-schedule"]}`}>
      <div className={styles["academic-schedule__header"]}>
        <h3 className={styles["academic-schedule__title"]}>
          Horario académico
        </h3>
        <button
          type="button"
          onClick={onUpdateClick}
          aria-label="Actualizar horario"
          title="Actualizar horario"
          className={styles["schedule-upload__icon-btn"]}
        >
          <Upload size={16} aria-hidden="true" />
        </button>
      </div>

      {loading && (
        <p className={styles["academic-schedule__message"]}>Cargando…</p>
      )}

      {!loading && error && (
        <div role="alert" className={styles["academic-schedule__message"]}>
          <p className={styles["academic-schedule__message-error"]}>{error}</p>
          <button
            type="button"
            onClick={onRefresh}
            className={shared["btn-secondary"]}
          >
            Reintentar
          </button>
        </div>
      )}

      {!loading && !error && !schedule && (
        <p className={styles["academic-schedule__message"]}>
          No fue posible obtener la información del horario para este periodo
        </p>
      )}

      {!loading && !error && schedule && (
        <div className={styles["academic-schedule__table-wrap"]}>
          <table className={styles["academic-schedule__table"]}>
            <thead>
              <tr className={styles["academic-schedule__table-header-row"]}>
                <th
                  className={`${styles["academic-schedule__table-header"]} ${styles["academic-schedule__table-header--period"]}`}
                >
                  Periodo
                </th>
                {DIAS.map((dia) => (
                  <th key={dia} className={styles["academic-schedule__table-header"]}>
                    {dia}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr
                  key={`${row.label}-${row.start}-${index}`}
                  className={styles["academic-schedule__row"]}
                >
                  <td className={styles["academic-schedule__period-cell"]}>
                    <div className={styles["academic-schedule__period-name"]}>
                      {row.label}
                    </div>
                    <div className={styles["academic-schedule__period-time"]}>
                      {formatRange(row.start, row.end)}
                    </div>
                  </td>

                  {DIAS.map((dia, dayIndex) => {
                    const weekday = dayIndex + 1; // ISO: 1=Lun … 6=Sáb
                    const blocks = row.cells.get(weekday) ?? [];
                    return (
                      <td key={dia} className={styles["academic-schedule__cell"]}>
                        {blocks.map((block) => (
                          <div
                            key={block.id_block}
                            className={styles["academic-schedule__slot"]}
                          >
                            <span className={styles["academic-schedule__slot-code"]}>
                              {block.block_subject_code}
                            </span>
                            <span className={styles["academic-schedule__slot-name"]}>
                              {block.block_subject_name}
                            </span>
                          </div>
                        ))}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
