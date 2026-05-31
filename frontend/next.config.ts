import type { NextConfig } from "next";
import fs from "fs";
import path from "path";

// Extrai dinamicamente a URL do ngrok ativa do .env do backend para liberar o HMR no Turbopack
let allowedOrigins: string[] = [];
try {
  const envPath = path.resolve(__dirname, "../backend/.env");
  if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, "utf-8");
    const match = envContent.match(/APP_URL=["']?([^"'\r\n]+)["']?/);
    if (match && match[1]) {
      const url = new URL(match[1]);
      allowedOrigins.push(url.host);
    }
  }
} catch (err) {
  console.warn("⚠️  Aviso: Não foi possível carregar a URL do ngrok automaticamente do .env do backend", err);
}

const nextConfig: NextConfig = {
  // Libera conexões WebSocket e assets vindos do ngrok no modo de desenvolvimento
  allowedDevOrigins: allowedOrigins.length > 0 ? allowedOrigins : undefined,
  async rewrites() {
    return [
      {
        source: "/api-backend/:path*",
        destination: "http://127.0.0.1:3333/api/:path*",
      },
    ];
  },
};

export default nextConfig;
