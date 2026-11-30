import type { Metadata } from "next";
import { Outfit, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const outfit = Outfit({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  variable: "--font-outfit",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "I Olimpiadas Familiares · Malinalco 2026 | Arias / Salazar",
  description:
    "Plataforma oficial en vivo de las I Olimpiadas Familiares Arias / Salazar en Camper Club, Malinalco (25–26 Diciembre 2026). Medallero, programa, 16 disciplinas y 11 delegaciones.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${outfit.variable} ${plusJakartaSans.variable}`}
    >
      <body className="min-h-screen bg-[#F7F4EC] text-[#161B18] antialiased selection:bg-[#006847]/15 selection:text-[#006847]">
        {children}
      </body>
    </html>
  );
}
