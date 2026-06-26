import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Damnificados Terremoto Venezuela",
    template: "%s · Damnificados Terremoto Venezuela",
  },
  description:
    "Plataforma para reportar y coordinar ayuda a las víctimas del terremoto en Venezuela. Reporta tu situación o la de un familiar en pocos minutos.",
  applicationName: "Damnificados Terremoto Venezuela",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0d9488",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={`${geistSans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <a href="#contenido" className="skip-link">
          Saltar al contenido
        </a>
        {children}
      </body>
    </html>
  );
}
