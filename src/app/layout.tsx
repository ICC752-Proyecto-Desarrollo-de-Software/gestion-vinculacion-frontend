import type { Metadata } from "next";
import { Roboto } from "next/font/google";
import { AuthProvider } from "@/modules/auth/providers/auth-provider";
import { StaffStatusProvider } from "@/modules/auth/providers/staff-status-provider";
import "./globals.css";

const roboto = Roboto({
  weight: ["400", "500", "700", "900"],
  subsets: ["latin"],
  variable: "--font-roboto",
  display: "swap",
});

export const metadata: Metadata = {
  title: "VcT",
  description: 
    "Plataforma de Gestión de Laborantías para la división de Vinculación Temprana de la Universidad de La Frontera",
  icons: {
    icon: "/favicon.webp",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${roboto.variable}`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                var t = localStorage.getItem("vct.theme");
                var d = (t === "light" || t === "dark") ? t
                  : (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
                document.documentElement.setAttribute("data-theme", d);
              } catch (e) {}
            `,
          }}
        />
      </head>
      <body>
        <AuthProvider>
          {/* Estado del perfil del laborante (`GET /student-staff/me`) una
              sola vez por sesión, compartido por login, onboarding y
              dashboard. */}
          <StaffStatusProvider>{children}</StaffStatusProvider>
        </AuthProvider>
      </body>
    </html>
  );
}