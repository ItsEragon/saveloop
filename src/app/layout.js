import { app } from "@/config/app";
import "./globals.css";

export const metadata = {
  title: app.name,
  description: app.description,
  manifest: "/manifest.webmanifest",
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

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
