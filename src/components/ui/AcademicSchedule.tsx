// src/components/ui/HorarioAcademico.tsx
import React from "react";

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
    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
      {/* Cabecera del bloque de horario con el botón Actualizar */}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-700">
          Horario académico
        </h3>
        <button
          type="button"
          className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl transition-colors shadow-sm cursor-pointer"
        >
          Actualizar
        </button>
      </div>

      {/* Tabla con scroll horizontal responsivo */}
      <div className="w-full overflow-x-auto rounded-xl border border-sky-200">
        <table className="w-full border-collapse text-center text-xs">
          <thead>
            <tr className="bg-[#bfe2ff] text-sky-950 font-bold">
              <th className="p-2 border border-sky-300 w-20">Periodo</th>
              {dias.map((dia) => (
                <th
                  key={dia}
                  className="p-2 border border-sky-300 min-w-[120px]"
                >
                  {dia}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {datosHorario.map((bloque, index) => (
              <tr key={index} className="hover:bg-slate-50 transition-colors">
                <td className="p-2 border border-sky-200 bg-sky-50 font-semibold text-slate-700">
                  <div className="text-sm font-bold">{bloque.periodo}</div>
                  <div className="text-[10px] text-slate-500 whitespace-pre-line">
                    {bloque.hora}
                  </div>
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
                    <td
                      key={diaKey}
                      className="p-1 border border-sky-200 h-16 align-middle"
                    >
                      {clase ? (
                        <div className="bg-sky-100/80 hover:bg-sky-200 p-1.5 rounded-lg border border-sky-300 text-sky-950 flex flex-col justify-center h-full transition-colors cursor-pointer">
                          <span className="font-extrabold text-[11px]">
                            {clase.codigo}
                          </span>
                          <span className="font-bold text-[10px] leading-tight">
                            {clase.nombre}
                          </span>
                          <span className="text-[9px] text-slate-600">
                            {clase.sala}
                          </span>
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
