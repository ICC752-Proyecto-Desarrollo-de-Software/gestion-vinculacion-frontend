// src/app/(auth)/(onboarding)/layout.tsx
/**
 * Layout del flujo de onboarding (paso-1, paso-2, paso-3).
 *
 * Protege las rutas: requiere sesión válida y rol "laborante"
 * (un coordinador autenticado es redirigido a `/`).
 *
 * `OnboardingGate` consulta `GET /student-staff/me` antes de renderizar los
 * pasos: si el laborante ya registró su perfil, lo manda al dashboard en vez
 * de volver a mostrar el formulario (y limpia el borrador guardado).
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
