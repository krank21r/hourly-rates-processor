import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import Navbar from "@/components/Navbar";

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
    <html lang="en">
      <body className={`${inter.variable} antialiased bg-background text-foreground min-h-screen`}>
        <div className="min-h-screen bg-background bg-pattern">
          <Navbar />
          <main className="container-content py-2">
            {children}
          </main>
        </div>
        <Toaster />
      </body>
    </html>
  );
}