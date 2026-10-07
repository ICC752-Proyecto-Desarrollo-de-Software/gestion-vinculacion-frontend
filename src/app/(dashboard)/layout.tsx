export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      {/* Layout compartido con contenedor preparado para Sidebar y Footer */}
      <main className="flex flex-1 flex-col">{children}</main>
    </div>
  );
}
