import { app } from "@/config/app";
import ServiceWorkerRegistrar from "@/components/ServiceWorkerRegistrar";
import GlassPerformanceGuard from "@/components/GlassPerformanceGuard";
import GlassThemeProvider from "@/components/GlassThemeProvider";
import { GLASS_INIT_SCRIPT } from "@/lib/glassAppearance";
import "./globals.css";

export const metadata = {
  title: app.name,
  description: app.description,
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: app.name,
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/brand/saveloop/favicon.svg", type: "image/svg+xml" },
      { url: "/brand/saveloop/favicon.ico", sizes: "any" },
      { url: "/brand/saveloop/favicon-16.png", sizes: "16x16", type: "image/png" },
      { url: "/brand/saveloop/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/brand/saveloop/favicon-48.png", sizes: "48x48", type: "image/png" },
    ],
    apple: [
      {
        url: "/brand/saveloop/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#eef3f0" },
    { media: "(prefers-color-scheme: dark)", color: "#061315" },
  ],
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: GLASS_INIT_SCRIPT }} />
      </head>
      <body>
        <GlassThemeProvider>
          <GlassPerformanceGuard />
          <ServiceWorkerRegistrar />
          {children}
        </GlassThemeProvider>
      </body>
    </html>
  );
}
