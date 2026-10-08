"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  LayoutGrid,
  Calendar,
  Clock,
  Mail,
  User,
  Send,
  BarChart3,
  Settings,
  ChevronDown,
  Menu,
  X,
} from "lucide-react";

interface SubMenuItem {
  name: string;
  href: string;
  icon: React.ElementType;
}

interface MenuItem {
  name: string;
  href?: string;
  icon: React.ElementType;
  subItems?: SubMenuItem[];
}

const menuItems: MenuItem[] = [
  { name: "Inicio", href: "/", icon: Home },
  {
    name: "Actividades",
    icon: LayoutGrid,
    subItems: [
      { name: "Calendario", href: "/calendario", icon: Calendar },
      { name: "Línea de tiempo", href: "/linea-tiempo", icon: Clock },
      { name: "Invitaciones", href: "/invitaciones", icon: Mail },
    ],
  },
  { name: "Equipo", href: "/equipo", icon: User },
  { name: "Trazabilidad", href: "/trazabilidad", icon: Send },
  { name: "Informes", href: "/informes", icon: BarChart3 },
];

export default function Sidebar() {
  const pathname = usePathname();

  // Estado para abrir/cerrar el sidebar en móviles
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  // Función helper para saber si una sub-ruta está activa
  const isSubItemActive = (subItems?: SubMenuItem[]) => {
    return subItems?.some((sub) => pathname === sub.href);
  };

  // Estado para desplegar "Actividades"
  const [isActividadesOpen, setIsActividadesOpen] = useState(() => {
    const actividades = menuItems.find((item) => item.name === "Actividades");
    return isSubItemActive(actividades?.subItems);
  });

  // Efecto para abrir el submenú si la URL coincide y cerrar el sidebar móvil tras cambiar de página
  useEffect(() => {
    const actividades = menuItems.find((item) => item.name === "Actividades");
    if (isSubItemActive(actividades?.subItems)) {
      setIsActividadesOpen(true);
    }
    // Cierra el sidebar en móvil cuando se navega a otra pantalla
    setIsMobileOpen(false);
  }, [pathname]);

  return (
    <>
      {/* 1. Botón flotante de Menú (Solo visible en pantallas pequeñas 'md:hidden') */}
      <div className="md:hidden fixed top-4 left-4 z-50">
        <button
          type="button"
          onClick={() => setIsMobileOpen((prev) => !prev)}
          className="p-2.5 rounded-xl bg-white border border-gray-200 text-gray-700 shadow-sm focus:outline-none active:bg-gray-100"
          aria-label="Abrir menú"
        >
          {isMobileOpen ? (
            <X className="w-5 h-5" />
          ) : (
            <Menu className="w-5 h-5" />
          )}
        </button>
      </div>

      {/* 2. Fondo oscuro translúcido para móvil (Cierra el sidebar al hacer clic afuera) */}
      {isMobileOpen && (
        <div
          className="md:hidden fixed inset-0 bg-black/40 z-40 backdrop-blur-xs transition-opacity"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* 3. Contenedor del Sidebar */}
      <aside
        className={`fixed md:sticky top-0 left-0 z-50 h-screen w-64 bg-white border-r border-gray-200 flex flex-col justify-between p-6 shrink-0 transition-transform duration-300 ease-in-out ${
          isMobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        {/* Encabezado / Logo */}
        <div>
          <div className="mb-8 flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-gray-900 tracking-tight">
                UFRO
              </h1>
              <p className="text-xs text-gray-500 font-medium">
                Vinculación Temprana
              </p>
            </div>
            {/* Botón X dentro del sidebar solo para móvil */}
            <button
              type="button"
              onClick={() => setIsMobileOpen(false)}
              className="md:hidden p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Lista de Navegación Principal */}
          <nav className="space-y-1">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const hasSubItems = Boolean(
                item.subItems && item.subItems.length > 0,
              );
              const isParentActive = isSubItemActive(item.subItems);
              const isActive = item.href ? pathname === item.href : false;

              if (hasSubItems) {
                return (
                  <div key={item.name}>
                    {/* Botón Padre (Actividades) */}
                    <button
                      type="button"
                      onClick={() => setIsActividadesOpen((prev) => !prev)}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                        isParentActive
                          ? "text-slate-900 font-semibold"
                          : "text-gray-500 hover:bg-gray-50 hover:text-gray-800"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Icon
                          className={`w-4 h-4 ${
                            isParentActive ? "text-blue-600" : "text-gray-400"
                          }`}
                        />
                        <span>{item.name}</span>
                      </div>
                      <ChevronDown
                        className={`w-4 h-4 text-gray-400 transition-transform duration-200 ${
                          isActividadesOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    {/* Submenú desplegable */}
                    {isActividadesOpen && (
                      <div className="ml-4 pl-3 border-l border-gray-200 my-1 space-y-1">
                        {item.subItems?.map((subItem) => {
                          const SubIcon = subItem.icon;
                          const isSubActive = pathname === subItem.href;

                          return (
                            <Link
                              key={subItem.name}
                              href={subItem.href}
                              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                                isSubActive
                                  ? "bg-slate-100 text-slate-900 font-semibold"
                                  : "text-gray-500 hover:bg-gray-50 hover:text-gray-800"
                              }`}
                            >
                              <SubIcon
                                className={`w-3.5 h-3.5 ${
                                  isSubActive
                                    ? "text-blue-600"
                                    : "text-gray-400"
                                }`}
                              />
                              <span>{subItem.name}</span>
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              }

              // Enlaces normales de nivel superior
              return (
                <Link
                  key={item.name}
                  href={item.href!}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-slate-100 text-slate-900 font-semibold"
                      : "text-gray-500 hover:bg-gray-50 hover:text-gray-800"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon
                      className={`w-4 h-4 ${
                        isActive ? "text-blue-600" : "text-gray-400"
                      }`}
                    />
                    <span>{item.name}</span>
                  </div>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Sección inferior (Configuración) */}
        <div className="pt-4 border-t border-gray-100">
          <Link
            href="/configuracion"
            className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
              pathname === "/configuracion"
                ? "bg-slate-100 text-slate-900 font-semibold"
                : "text-gray-500 hover:bg-gray-50 hover:text-gray-800"
            }`}
          >
            <Settings className="w-4 h-4 text-gray-400" />
            <span>Configuración</span>
          </Link>
        </div>
      </aside>
    </>
  );
}
