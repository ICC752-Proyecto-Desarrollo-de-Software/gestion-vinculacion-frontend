import styles from "./AcademicSchedule.module.css";
import shared from "@/styles/shared.module.css";

const dias = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

const datosHorario = [
  {
    periodo: "1º",
    hora: "08:30\n09:30",
    jueves: { codigo: "EEF056-2", nombre: "HANDBOL", sala: "CANCHA 1 G.O." },
  },
  {
    periodo: "2º",
    hora: "09:40\n10:40",
    jueves: { codigo: "EEF056-2", nombre: "HANDBOL", sala: "CANCHA 1 G.O." },
  },
  {
    periodo: "3º",
    hora: "10:50\n11:50",
    lunes: {
      codigo: "ICC755-1",
      nombre: "DIS. PROY. ING.",
      sala: "LAB. COMP. 102",
    },
    miercoles: {
      codigo: "ICC752-1",
      nombre: "PROY. DES. SOFTW",
      sala: "LAB. COMP. 102",
    },
    jueves: {
      codigo: "ICC404-1",
      nombre: "DES. DE AGENT. DE",
      sala: "LAB. COM. 100",
    },
    viernes: {
      codigo: "ICC755-1",
      nombre: "DIS. PROY. ING.",
      sala: "LAB. COMP. 102",
    },
  },
  {
    periodo: "4º",
    hora: "12:00\n13:00",
    lunes: {
      codigo: "ICC755-1",
      nombre: "DIS. PROY. ING.",
      sala: "LAB. COMP. 102",
    },
    miercoles: {
      codigo: "ICC752-1",
      nombre: "PROY. DES. SOFTW",
      sala: "LAB. COMP. 102",
    },
    jueves: {
      codigo: "ICC404-1",
      nombre: "DES. DE AGENT. DE",
      sala: "LAB. COM. 100",
    },
    viernes: {
      codigo: "ICC755-1",
      nombre: "DIS. PROY. ING.",
      sala: "LAB. COMP. 102",
    },
  },
  {
    periodo: "Alm.",
    hora: "13:10\n14:10",
  },
  {
    periodo: "5º",
    hora: "14:30\n15:30",
    lunes: {
      codigo: "ICC752-1",
      nombre: "PROY. DES. SOFTW",
      sala: "LAB. COMP. 101",
    },
  },
  {
    periodo: "6º",
    hora: "15:40\n16:40",
    lunes: {
      codigo: "ICC752-1",
      nombre: "PROY. DES. SOFTW",
      sala: "LAB. COMP. 101",
    },
  },
  {
    periodo: "7º",
    hora: "16:50\n17:50",
    lunes: {
      codigo: "ICC404-1",
      nombre: "DES. DE AGENT. DE",
      sala: "LAB. COMP. 203",
    },
    jueves: {
      codigo: "ICC801-1",
      nombre: "SIST. DISTRIBUI",
      sala: "LAB. COMP. 202",
    },
  },
  {
    periodo: "8º",
    hora: "18:00\n19:00",
    lunes: { codigo: "ICC750-1", nombre: "DIREC. PROYECTO", sala: "D-100" },
    miercoles: { codigo: "ICC750-1", nombre: "DIREC. PROYECTO", sala: "D-103" },
    jueves: {
      codigo: "ICC801-1",
      nombre: "SIST. DISTRIBUI",
      sala: "LAB. COMP. 202",
    },
    viernes: {
      codigo: "ICC801-1",
      nombre: "SIST. DISTRIBUI",
      sala: "LAB. COMP. 100",
    },
  },
  {
    periodo: "9º",
    hora: "19:10\n20:10",
    lunes: { codigo: "ICC750-1", nombre: "DIREC. PROYECTO", sala: "D-100" },
    miercoles: { codigo: "ICC750-1", nombre: "DIREC. PROYECTO", sala: "D-103" },
    viernes: {
      codigo: "ICC752-1",
      nombre: "PROY. DES. SOFTW",
      sala: "LAB. COMP. 203",
    },
  },
  {
    periodo: "10º",
    hora: "20:20\n21:20",
    viernes: {
      codigo: "ICC752-1",
      nombre: "PROY. DES. SOFTW",
      sala: "LAB. COMP. 203",
    },
  },
];

export default function AcademicSchedule() {
  return (
    <div className={`${shared["card"]} ${styles["academic-schedule"]}`}>
      <div className={styles["academic-schedule__header"]}>
        <h3 className={styles["academic-schedule__title"]}>Horario académico</h3>
        <button 
          type="button" 
          className={`${shared["btn-primary"]} ${shared["btn--sm"]} ${styles["academic-schedule__button"]}`}
        >
          Actualizar
        </button>
      </div>

      <div className={styles["academic-schedule__table-wrap"]}>
        <table className={styles["academic-schedule__table"]}>
          <thead>
            <tr className={styles["academic-schedule__table-header-row"]}>
              <th className={`${styles["academic-schedule__table-header"]} ${styles["academic-schedule__table-header--period"]}`}>
                Periodo
              </th>
              {dias.map((dia) => (
                <th key={dia} className={styles["academic-schedule__table-header"]}>
                  {dia}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {datosHorario.map((bloque, index) => (
              <tr key={index} className={styles["academic-schedule__row"]}>
                <td className={styles["academic-schedule__period-cell"]}>
                  <div className={styles["academic-schedule__period-name"]}>{bloque.periodo}</div>
                  <div className={styles["academic-schedule__period-time"]}>{bloque.hora}</div>
                </td>

                {dias.map((diaKey) => {
                  const keyLower = diaKey
                    .toLowerCase()
                    .normalize("NFD")
                    .replace(/[\u0300-\u036f]/g, "") as keyof typeof bloque;
                  const clase = bloque[keyLower] as
                    | { codigo: string; nombre: string; sala: string }
                    | undefined;

                  return (
                    <td key={diaKey} className={styles["academic-schedule__cell"]}>
                      {clase ? (
                        <div className={styles["academic-schedule__slot"]}>
                          <span className={styles["academic-schedule__slot-code"]}>{clase.codigo}</span>
                          <span className={styles["academic-schedule__slot-name"]}>{clase.nombre}</span>
                          <span className={styles["academic-schedule__slot-room"]}>{clase.sala}</span>
                        </div>
                      ) : null}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
