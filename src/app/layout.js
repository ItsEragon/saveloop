import { app } from "@/config/app";
import "./globals.css";

export const metadata = { title: app.name, description: app.description };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
