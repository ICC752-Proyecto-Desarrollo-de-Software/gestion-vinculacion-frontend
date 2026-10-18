// src/app/(auth)/(onboarding)/layout.tsx
/**
 * Layout del flujo de onboarding (paso-1, paso-2, paso-3).
 *
 * Protege las rutas: requiere sesión válida y rol "laborante"
 * (un coordinador autenticado es redirigido a `/`).
 *
 * Además provee el borrador compartido entre pasos (`OnboardingProvider`),
 * para acumular los datos del formulario y enviarlos todos al final.
 */
import AuthGuard from "@/modules/auth/components/auth-guard";
import { OnboardingProvider } from "@/modules/auth/providers/onboarding-provider";

export default function OnboardingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard requiredRole="laborante">
      <OnboardingProvider>{children}</OnboardingProvider>
    </AuthGuard>
  );
}
