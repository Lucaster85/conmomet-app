import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import theme from './theme';

import MuiXProvider from "./MuiXProvider";
import ClarityAnalytics from "../components/ClarityAnalytics";
import { EnvironmentProvider } from "../components/EnvironmentProvider";
import { getEnvironmentConfig } from "../config/environment";

// Fuerza renderizado dinámico por request, para que process.env se lea en runtime
export const dynamic = 'force-dynamic';

// Las fuentes viven en ./fonts y no se bajan de Google en el build: una respuesta rara de Google Fonts
// llegó a cortar un deploy. Son variables (un archivo cubre todos los pesos), subconjunto latin.
const plusJakartaSans = localFont({
  src: "./fonts/plus-jakarta-sans-latin.woff2",
  variable: "--font-plus-jakarta",
  weight: "300 800",
  display: "swap",
});

// Tipografía display de la web pública (titulares); el cuerpo usa Plus Jakarta Sans.
const montserrat = localFont({
  src: "./fonts/montserrat-latin.woff2",
  variable: "--font-montserrat",
  weight: "600 800",
  display: "swap",
});

// generateMetadata y no un `metadata` fijo: el título lleva el prefijo del ambiente ("[TEST] Conmomet
// App") para distinguir pestañas, y se lee de la env var en cada request (FLOWS.md §80).
export function generateMetadata(): Metadata {
  const { label, appName } = getEnvironmentConfig();
  return {
    title: label ? `[${label}] ${appName} App` : `${appName} App`,
    description: `Sistema de gestión ${appName}`,
    // Google muestra el favicon en los resultados y pide un tamaño múltiplo de 48 px: además del SVG van
    // el .ico y los PNG de 48 y 96 (todos de la carpeta de marca).
    icons: {
      icon: [
        { url: "/brand/favicon.ico", sizes: "48x48" },
        { url: "/brand/icon-48.png", sizes: "48x48", type: "image/png" },
        { url: "/brand/icon-96.png", sizes: "96x96", type: "image/png" },
        { url: "/brand/favicon.svg", type: "image/svg+xml" },
      ],
      apple: "/brand/apple-touch-icon.png",
    },
    manifest: "/manifest.webmanifest",
    // iOS exige esto para permitir Web Push: la app tiene que poder instalarse en la pantalla de
    // inicio y abrir en modo standalone, no alcanza con el manifest solo (ver FLOWS.md flujo 28).
    appleWebApp: {
      capable: true,
      statusBarStyle: "default",
      title: label ? `${appName} ${label}` : appName,
    },
  };
}

// themeColor vive acá y no en `metadata` — Next 15 lo movió a un export aparte; dejarlo en
// metadata no tira error pero se ignora en silencio. En un ambiente con marca, la barra del
// navegador en el celular toma el color del ambiente; sin marca, el rojo de siempre.
export function generateViewport(): Viewport {
  const { label, color } = getEnvironmentConfig();
  return { themeColor: label ? color : "#F44336" };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const environment = getEnvironmentConfig();
  const runtimeEnv = JSON.stringify({
    API_BASE_URL: process.env.API_BASE_URL || process.env.NEXT_PUBLIC_API_BASE_URL || '',
    GOOGLE_PLACES_API_KEY: process.env.GOOGLE_PLACES_API_KEY || process.env.NEXT_PUBLIC_GOOGLE_PLACES_API_KEY || '',
    CLARITY_PROJECT_ID: process.env.CLARITY_PROJECT_ID || process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID || '',
  }).replace(/</g, '\\u003c');

  return (
    <html lang="es-AR">
      <body
        className={`${plusJakartaSans.variable} ${montserrat.variable} antialiased`}
      >
        {/* Runtime env vars — leídas en el servidor, disponibles en el cliente */}
        <script dangerouslySetInnerHTML={{ __html: `window.__ENV__ = ${runtimeEnv};` }} />
        <ClarityAnalytics />
        <ThemeProvider theme={theme}>
          <CssBaseline />
          <MuiXProvider>
            <EnvironmentProvider value={environment}>
              {children}
            </EnvironmentProvider>
          </MuiXProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
