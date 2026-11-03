import type { ElementType } from "react";
import {
  Home, LayoutGrid, Calendar, Clock, Mail, BriefcaseBusiness,
  Users, Send, UserPlus, BarChart3, History, FileCheck, Settings,
} from "lucide-react";

export interface NavLinkItem {
  name: string;
  href: string;
  icon: ElementType;
}

export interface NavGroupItem {
  name: string;
  icon: ElementType;
  subItems: NavLinkItem[];
}

export type MenuItem = NavLinkItem | NavGroupItem;

export const isGroup = (item: MenuItem): item is NavGroupItem => "subItems" in item;

export const isGroupActive = (group: NavGroupItem, pathname: string) =>
  group.subItems.some((sub) => sub.href === pathname);

/**
 * Fuente de verdad de qué ruta pertenece a cuál rol: los route groups
 * `src/app/(dashboard)/(coordinador)/` y `src/app/(dashboard)/(laborante)/`.
 * Estos menús solo filtran la UI; la protección real de la URL vive en los
 * layouts de cada grupo (`RoleGuard`).
 */
const MENU_COORDINADOR: MenuItem[] = [
  { 
    name: "Inicio", 
    href: "/", 
    icon: Home 
  },
  {
    name: "Actividades",
    icon: LayoutGrid,
    subItems: [
      { 
        name: "Calendario", 
        href: "/calendario", 
        icon: Calendar 
      },
      { 
        name: "Línea de tiempo", 
        href: "/linea-tiempo", 
        icon: Clock 
      },
      { 
        name: "Invitaciones", 
        href: "/invitaciones", 
        icon: Mail 
      },
    ],
  },
  {
    name: "Equipo",
    icon: BriefcaseBusiness,
    subItems: [
      { 
        name: "Miembros", 
        href: "/miembros", 
        icon: Users 
      },
      { 
        name: "Solicitudes", 
        href: "/solicitudes", 
        icon: UserPlus 
      },
    ],
  },
  { 
    name: "Trazabilidad", 
    href: "/trazabilidad", 
    icon: Send 
  },
  { 
    name: "Informes", 
    href: "/informes", 
    icon: BarChart3 
  },
];

const MENU_LABORANTE: MenuItem[] = [
  { 
    name: "Inicio", 
    href: "/", 
    icon: Home 
  },
  {
    name: "Actividades",
    icon: LayoutGrid,
    subItems: [
      { 
        name: "Calendario", 
        href: "/calendario", 
        icon: Calendar 
      },
      { 
        name: "Invitaciones", 
        href: "/invitaciones", 
        icon: Mail 
      },
      { 
        name: "Historial", 
        href: "/historial", 
        icon: History 
      },
    ],
  },
  { 
    name: "Constancias", 
    href: "/constancias", 
    icon: FileCheck 
  },
];

/** Menú vacío mientras no hay sesión: evita pintar el menú de un rol equivocado. */
export const EMPTY_MENU: MenuItem[] = [];

export const CONFIG_ITEM: NavLinkItem = {
  name: "Configuración",
  href: "/configuracion",
  icon: Settings,
};

export const getMenuItems = (role?: string): MenuItem[] =>
  role === "laborante" ? MENU_LABORANTE : MENU_COORDINADOR;
