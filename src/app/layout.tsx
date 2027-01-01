
import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";

export const metadata: Metadata = {
  title: {
    default: "Makgotla | Traditional Governance Platform",
    template: "%s | Makgotla",
  },
  description:
    "A digital platform for traditional governance administration, community services and household management.",
  applicationName: "Makgotla",
  keywords: [
    "Traditional governance",
    "Community management",
    "Traditional authorities",
    "South Africa",
    "Community services",
  ],
  robots: {
    index: false,
    follow: false,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#14251f",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body><ThemeProvider>{children}</ThemeProvider></body>
    </html>
  );
}
