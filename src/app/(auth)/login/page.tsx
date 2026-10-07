export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center p-6 bg-zinc-50 dark:bg-black">
      <div className="w-full max-w-md rounded-lg border border-zinc-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          Iniciar Sesión
        </h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          Accede a la plataforma de gestión de vinculación.
        </p>
      </div>
    </div>
  );
}
