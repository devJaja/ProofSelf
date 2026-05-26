import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { Header } from "@/components/Header";

const geist = Geist({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "ProofSelf — Prove Your Growth on Celo",
  description: "Privacy-first personal growth with verifiable on-chain proofs. Track habits, earn rewards, prove yourself.",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "ProofSelf" },
  other: { "minipay-app": "true" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#22c55e",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${geist.className} bg-black text-white min-h-screen`}>
        <Providers>
          <Header />
          <main className="max-w-lg mx-auto px-4 py-6">
            {children}
          </main>
        </Providers>
      </body>
    </html>
  );
}
