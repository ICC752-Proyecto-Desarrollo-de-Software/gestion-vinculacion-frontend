import type { Metadata } from "next";
import { Roboto } from "next/font/google";
import { AuthProvider } from "@/modules/auth/providers/auth-provider";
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
    >
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}