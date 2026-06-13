import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import LayoutWrapper from "@/components/LayoutWrapper";

const inter = Inter({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export const metadata: Metadata = {
  title: "Hourly Rate Retriever - Hourly Rates & Data Management",
  description: "Comprehensive platform for processing work data, managing hourly rates, and handling various work-related tasks with efficiency and accuracy.",
  keywords: ["Hourly Rate Retriever", "Hourly Rates", "Data Management", "CSV Processing", "Unit Cost"],
  authors: [{ name: "Hourly Rate Retriever Team" }],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="light">
      <body className={`${inter.variable} antialiased bg-gray-50 text-gray-900 min-h-screen`}>
        <LayoutWrapper>
          {children}
        </LayoutWrapper>
        <Toaster />
      </body>
    </html>
  );
}