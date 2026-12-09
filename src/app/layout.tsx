import type { Metadata } from "next";
import { Providers } from "@/components/Providers";


import "./globals.css";

export const metadata: Metadata = {
  title: "BSC Single-Token Gateway",
  description: "BEP-20 Token Detection & Swap Gateway",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-zinc-950 text-white antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}