// src/app/(auth)/(onboarding)/layout.tsx
/**
 * Layout del flujo de onboarding (paso-1, paso-2, paso-3 y /status).
 *
 * Protege las rutas: requiere sesión válida y rol "laborante"
 * (un coordinador autenticado es redirigido a `/`).
 *
 * `AuthGuard` consulta `GET /student-staff/me` antes de renderizar los
 * pasos y enruta según el estado del perfil: `sin_perfil` → `/paso-1`,
 * `pendiente|rechazado` → `/status`, `aprobado` → `/`.
 *
 * `OnboardingGate` aprovecha ese mismo estado para limpiar el borrador
 * guardado en localStorage de quien ya registró su perfil.
 *
 * Además provee el borrador compartido entre pasos (`OnboardingProvider`),
 * para acumular los datos del formulario y enviarlos todos al final.
 */
import AuthGuard from "@/modules/auth/components/AuthGuard";
import OnboardingGate from "@/modules/student-staff/components/OnboardingGate";
import { OnboardingProvider } from "@/modules/student-staff/providers/onboarding-provider";

export default function OnboardingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard requiredRole="laborante">
      <OnboardingProvider>
        <OnboardingGate>{children}</OnboardingGate>
      </OnboardingProvider>
    </AuthGuard>
  );
}
