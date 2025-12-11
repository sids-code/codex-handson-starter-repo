import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Titan Jewelry Design Studio",
  description: "Generate ecommerce-ready jewelry design imagery from prompts.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-50">{children}</body>
    </html>
  );
}
