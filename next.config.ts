import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Build estático (HTML en `out/`) servido por el Nginx del contenedor Docker.
  // Ver README → sección "Despliegue con Docker".
  output: "export",
};

export default nextConfig;
