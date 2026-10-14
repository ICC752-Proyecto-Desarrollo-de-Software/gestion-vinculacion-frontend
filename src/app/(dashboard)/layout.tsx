import AuthGuard from "@/modules/auth/auth-guard";
import Sidebar from "@/components/layout/Sidebar";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // TODO: por ahora el dashboard actual es solo para laborantes; cuando
    // existan los dos dashboards (laborante y coordinador), cambiar este guard
    // por la ruta/rol correspondiente a cada uno.
    <AuthGuard requiredRole="laborante">
      <div className="flex min-h-screen bg-gray-100">
        {/* Sidebar persistente */}
        <Sidebar />

        {/* Área de contenido principal */}
        <div className="flex-1 flex flex-col min-w-0">
          <main className="flex-1 p-6 overflow-y-auto">{children}</main>

          {/* Footer del Dashboard */}
          <footer className="border-t border-gray-200 bg-white px-6 py-4 text-xs text-gray-500 flex justify-between">
            <span>
              © 2026 Universidad de La Frontera - Sistema de Vinculación
            </span>
            <div className="space-x-4">
              <a href="#" className="hover:underline">
                Soporte
              </a>
              <a href="#" className="hover:underline">
                Privacidad
              </a>
              <a href="#" className="hover:underline">
                Contacto
              </a>
            </div>
          </footer>
        </div>
      </div>
    </AuthGuard>
  );
}
