import AuthGuard from "@/modules/auth/components/AuthGuard";
import Sidebar from "@/components/layout/Sidebar/Sidebar";
import PageSkeleton from "@/components/layout/PageSkeleton/PageSkeleton";
import { CalendarStateProvider } from "@/modules/calendar/providers/calendar-store";
import { ActivityDetailProvider } from "@/modules/activities/providers/activity-detail-provider";
import { AttendanceProvider } from "@/modules/attendance/providers/attendance-provider";
import styles from "./layout.module.css";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // Dashboard accesible a laborantes y coordinadores: el shell (sidebar,
    // footer y área de contenido) se pinta siempre; el guard solo cubre el
    // contenido de `<main>`, de modo que una carga dura no muestre pantalla
    // en blanco sino el skeleton de la página.
    <CalendarStateProvider>
      <AttendanceProvider>
        <ActivityDetailProvider>
          <div className={styles["dashboard-layout"]}>
            {/* Sidebar persistente (menú y perfil se resuelven dentro) */}
            <Sidebar />

            {/* Área de contenido principal */}
            <div className={styles["dashboard-layout__content"]}>
              <main className={styles["dashboard-layout__main"]}>
                <AuthGuard
                  requiredRole={["laborante", "coordinador"]}
                  fallback={<PageSkeleton />}
                >
                  {children}
                </AuthGuard>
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
      </AttendanceProvider>
    </CalendarStateProvider>
  );
}
