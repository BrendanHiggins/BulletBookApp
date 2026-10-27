import "@/lib/node-storage-polyfill";
import type { Metadata } from "next";
import { Inter, Roboto } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { SettingsProvider } from "@/context/settings-provider";
import { BooksProvider } from "@/hooks/use-books";
import { DynamicBackground } from "@/components/dynamic-background";
import { Toaster } from "@/components/ui/toaster";



const fontBody = Inter({
  subsets: ["latin"],
  variable: "--font-body",
});

const fontHeadline = Roboto({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-headline",
});

export const metadata: Metadata = {
  title: "BulletBook",
  description: "Your personal desktop book journal.",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon.png", type: "image/png", sizes: "512x512" },
    ],
    shortcut: "/favicon.ico",
    apple: "/icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body
        className={cn(
          "font-body antialiased",
          fontBody.variable,
          fontHeadline.variable
        )}
      >
        <SettingsProvider>
          <BooksProvider>
            <DynamicBackground />
            {children}
            <Toaster />
          </BooksProvider>
        </SettingsProvider>
      </body>
    </html>
  );
}
