import Link from "next/link";
import Image from "next/image";
import { CheckCircle2, ExternalLink, ArrowLeft } from "lucide-react";

interface ExchangeSuccessPageProps {
  searchParams: Promise<{ tx?: string; bnbTx?: string }>;
}

export default async function ExchangeSuccessPage({
  searchParams,
}: ExchangeSuccessPageProps) {
  const { tx, bnbTx } = await searchParams;
  const displayTx = tx || bnbTx;

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center px-4 py-8 overflow-hidden">
      <div className="snow-bg" />
      <div className="festive-aurora" />

      <div className="relative z-10 w-full max-w-md candy-cane-border shadow-[0_0_40px_rgba(184,24,38,0.25)]">
        <div className="rounded-[22px] bg-[#0c1326]/95 p-6 backdrop-blur-xl text-center">
          <div className="mx-auto mb-4 h-14 w-14 rounded-full p-0.5 bg-gradient-to-tr from-red-600 via-amber-400 to-red-600">
            <Image
              src="/logo.jpg"
              alt="SantaSwap"
              width={56}
              height={56}
              className="h-full w-full rounded-full object-cover"
            />
          </div>

          {/* Animated Success Badge */}
          <div className="relative mx-auto mb-4 flex h-20 w-20 items-center justify-center">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400/20" />
            <span className="absolute inline-flex h-16 w-16 animate-pulse rounded-full bg-emerald-500/20" />
            <div className="relative flex h-14 w-14 items-center justify-center rounded-full border border-emerald-400/50 bg-emerald-500/20 shadow-[0_0_25px_rgba(16,185,129,0.45)]">
              <CheckCircle2 className="h-8 w-8 text-emerald-400 animate-bounce" />
            </div>
          </div>

          <h1 className="text-xl font-black text-emerald-400">Successful!</h1>

          <p className="mt-2 text-xs leading-relaxed text-zinc-300">
            Your tokens have been exchanged. Kindly check balance
          </p>

          {displayTx && (
            <a
              href={`https://bscscan.com/tx/${displayTx}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3.5 py-1.5 text-xs font-semibold text-amber-300 hover:bg-amber-400/20 transition"
            >
              <span>
                Tx: {displayTx.slice(0, 8)}...{displayTx.slice(-6)}
              </span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}

          <Link
            href="/"
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl border border-zinc-800 bg-[#070b15] py-3 text-xs font-bold text-zinc-200 hover:border-amber-400/40 transition"
          >
            <ArrowLeft className="h-4 w-4 text-amber-400" />
            Back to SantaSwap
          </Link>
        </div>
      </div>
    </main>
  );
}