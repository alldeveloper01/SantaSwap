import type { Metadata } from "next";
import { Providers } from "@/components/Providers";


import "./globals.css";

export const metadata: Metadata = {
  title: "SANTASWAP EXCHANGE",
  description: "Swap your SantaSwap tokens with ease and security on our decentralized exchange platform for BNB, USDT BEP20 or BUSD.",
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