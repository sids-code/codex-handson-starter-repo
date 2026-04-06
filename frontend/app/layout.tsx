import type { Metadata } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";

import { Providers } from "@/app/providers";

import "./globals.css";

const sans = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const serif = Cormorant_Garamond({
  subsets: ["latin"],
  variable: "--font-serif",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Breville Giveaway Page",
  description: "Internal OpenAI page for secure Breville code claiming.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${sans.variable} ${serif.variable} min-h-screen bg-[#eceae7] text-[#252a33] antialiased`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
