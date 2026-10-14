// src/app/(auth)/(onboarding)/layout.tsx
/**
 * Layout del flujo de onboarding (paso-1, paso-2, paso-3).
 *
 * Protege las rutas del onboarding: requiere sesión válida y rol "laborante".
 * Un coordinador autenticado es redirigido a `/` (dashboard).
 */
import AuthGuard from "@/modules/auth/auth-guard";

export default function OnboardingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AuthGuard requiredRole="laborante">{children}</AuthGuard>;
}
