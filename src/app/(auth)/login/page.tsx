import type { Metadata } from "next";
import LoginForm from "@/modules/auth/components/LoginForm/LoginForm";
import PostLoginRedirect from "@/modules/student-staff/components/PostLoginRedirect";


export const metadata: Metadata = {
  title: "Iniciar sesión",
  description: "Inicia sesión con tu cuenta de Google institucional",
};

export default function LoginPage() {
  return (
    <>
      <LoginForm />
      {/* Redirección post-login fuera de `LoginForm`: mantiene `auth` sin
          dependencias de `student-staff`. */}
      <PostLoginRedirect />
    </>
  );
}
