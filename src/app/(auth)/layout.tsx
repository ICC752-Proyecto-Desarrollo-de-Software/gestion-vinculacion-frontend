// src/app/(auth)/layout.tsx
import React from "react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen w-full bg-white font-sans overflow-hidden">
      {/* 1. Panel Azul Izquierdo (Persistente en todo el flujo de Auth) */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-700 via-blue-800 to-[#002b5c] items-center justify-center p-12 relative select-none">
        <div className="border border-white/40 p-10 rounded-2xl flex flex-col items-center justify-center max-w-md w-full bg-white/5 backdrop-blur-xs shadow-2xl">
          {/* Aquí puedes poner tu logo institucional o imagen */}
          <div className="text-center text-white space-y-3">
            <h1 className="text-2xl font-bold tracking-wider">UNIVERSIDAD</h1>
            <h2 className="text-xl font-bold tracking-widest text-sky-200">
              DE LA FRONTERA
            </h2>
            <div className="w-12 h-1 bg-sky-400 mx-auto my-2 rounded-full"></div>
            <p className="text-xs uppercase tracking-widest text-sky-100 font-medium">
              Vinculación Temprana
            </p>
          </div>
        </div>
      </div>

      {/* 2. Panel Derecho (Dinámico: aquí se renderizan los formularios según la ruta actual: login, paso 1, paso 2) */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 sm:p-12 lg:p-16 overflow-y-auto">
        <div className="w-full max-w-md">{children}</div>
      </div>
    </div>
  );
}
