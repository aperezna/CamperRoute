import type { Metadata } from "next";
import "./globals.css";
import { LocaleProvider } from "../i18n";

export const metadata: Metadata = { title: "CamperRoute", description: "Overland telemetry" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><LocaleProvider>{children}</LocaleProvider></body></html>;
}
