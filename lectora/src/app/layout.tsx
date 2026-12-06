import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Lectora — tu biblioteca, a tu ritmo",
  description: "Una biblioteca personal para leer tus libros en todos tus dispositivos.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
