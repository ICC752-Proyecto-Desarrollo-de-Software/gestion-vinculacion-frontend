import AuthGuard from "@/modules/auth/components/AuthGuard";
import AuthLoadingView from "@/modules/auth/components/AuthLoadingView";
import Sidebar from "@/components/layout/Sidebar/Sidebar";
import { CalendarStateProvider } from "@/modules/calendar/providers/calendar-store";
import { ActivityDetailProvider } from "@/modules/activities/providers/activity-detail-provider";
import { SheetStackProvider } from "@/components/ui/SheetStack/SheetStack";
import styles from "./layout.module.css";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // Dashboard accesible a laborantes y coordinadores: el shell completo
    // (sidebar, providers, footer y contenido) solo se monta una vez autenticado.
    // Durante la resolución de la sesión se muestra una vista dedicada full-screen
    // evitando parpadeos de la interfaz protegida.
    <AuthGuard
      requiredRole={["laborante", "coordinador"]}
      fallback={<AuthLoadingView />}
    >
      <CalendarStateProvider>
        {/* Pila de side sheets (detalle de actividad → perfil de laborante). */}
        <SheetStackProvider>
          <ActivityDetailProvider>
            <div className={styles["dashboard-layout"]}>
              {/* Sidebar persistente (menú y perfil se resuelven dentro) */}
              <Sidebar />

              {/* Área de contenido principal */}
              <div className={styles["dashboard-layout__content"]}>
                <main className={styles["dashboard-layout__main"]}>
                  {children}
                  <footer className={styles["dashboard-layout__footer"]}>
                    <span>
                      © 2026 Universidad de La Frontera - Sistema de Vinculación
                    </span>
                    <div className={styles["dashboard-layout__footer-links"]}>
                      <a href="#" className={styles["dashboard-layout__footer-link"]}>
                        Soporte
                      </a>
                      <a href="#" className={styles["dashboard-layout__footer-link"]}>
                        Privacidad
                      </a>
                      <a href="#" className={styles["dashboard-layout__footer-link"]}>
                        Contacto
                      </a>
                    </div>
                  </footer>
                </main>
              </div>
            </div>
          </ActivityDetailProvider>
        </SheetStackProvider>
      </CalendarStateProvider>
    </AuthGuard>
  );
}
