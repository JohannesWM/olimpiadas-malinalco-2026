import type { Metadata } from "next";
import "@fontsource/outfit/400.css";
import "@fontsource/outfit/500.css";
import "@fontsource/outfit/600.css";
import "@fontsource/outfit/700.css";
import "@fontsource/outfit/800.css";
import "@fontsource/outfit/900.css";
import "@fontsource/plus-jakarta-sans/400.css";
import "@fontsource/plus-jakarta-sans/500.css";
import "@fontsource/plus-jakarta-sans/600.css";
import "@fontsource/plus-jakarta-sans/700.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Olimpiadas Familiares · Malinalco 2026",
  description:
    "Plataforma oficial en vivo de las Olimpiadas Familiares en Malinalco (26 de Diciembre 2026, 10:00–19:30). Clasificación por puntos, programa, 16 competencias, 8 equipos y 60 familiares.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="min-h-screen bg-[#F7F4EC] text-[#161B18] antialiased selection:bg-[#006847]/15 selection:text-[#006847]">
        {children}
      </body>
    </html>
  );
}
