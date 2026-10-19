// src/app/(auth)/login/page.tsx
import type { Metadata } from "next";
import LoginForm from "@/modules/auth/components/LoginForm/LoginForm";

export const metadata: Metadata = {
  title: "Iniciar sesión",
  description: "Inicia sesión con tu cuenta de Google institucional",
};

export default function LoginPage() {
  return <LoginForm />;
}
