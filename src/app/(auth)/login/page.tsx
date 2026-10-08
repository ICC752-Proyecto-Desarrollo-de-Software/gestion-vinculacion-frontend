import type { Metadata } from "next";
import LoginForm from "@/modules/auth/components/login-form";

export const metadata: Metadata = {
  title: "Iniciar sesión",
  description: "Inicia sesión con tu cuenta de Google",
};

export default function LoginPage() {
  return (
    <main>
      <LoginForm />
    </main>
  );
}
