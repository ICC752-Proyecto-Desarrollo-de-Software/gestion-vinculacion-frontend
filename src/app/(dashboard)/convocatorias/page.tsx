"use client";

import { useAuth } from "@/modules/auth/providers/auth-provider";
import LaboranteInvitations from "@/modules/invitations/components/LaboranteInvitations/LaboranteInvitations";
import CoordinadorInvitations from "@/modules/invitations/components/CoordinadorInvitations/CoordinadorInvitations";

export default function ConvocatoriasPage() {
  const { session } = useAuth();

  // El `AuthGuard` del layout solo monta children con la sesión resuelta:
  // aquí `session` siempre existe (no hay estado de carga propio).
  // Misma URL para ambos roles: dos `page.tsx` con la misma ruta chocarían
  // con `duplicate path` en Next.js, así que la variante se resuelve aquí
  // (mismo patrón que la vista de inicio).
  return session?.role === "coordinador"
    ? <CoordinadorInvitations />
    : <LaboranteInvitations />;
}
