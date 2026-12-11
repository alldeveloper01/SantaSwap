import Link from "next/link";
import Image from "next/image";
import {
  CheckCircle2,
  ExternalLink,
  ArrowLeft,
  MessageCircle,
} from "lucide-react";
import Stage2PaymentCard from "@/components/Stage2PaymentCard";

interface SuccessPageProps {
  searchParams: Promise<{ tx?: string; orderId?: string }>;
}

export default async function SuccessPage({ searchParams }: SuccessPageProps) {
  const { tx, orderId } = await searchParams;
  const resolvedOrderId = orderId || tx || "ORDER-DEFAULT";
  const supportLink = (
    process.env.SUPPORT_LINK ||
    process.env.NEXT_PUBLIC_SUPPORT_LINK ||
    ""
  ).trim();

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center px-4 py-8 overflow-hidden">
      <div className="snow-bg" />
      <div className="festive-aurora" />

      <div className="relative z-10 w-full max-w-md candy-cane-border shadow-[0_0_40px_rgba(184,24,38,0.25)]">
        <div className="rounded-[22px] bg-[#0c1326]/95 p-6 backdrop-blur-xl text-center">
          <div className="mx-auto mb-3 h-14 w-14 rounded-full p-0.5 bg-gradient-to-tr from-red-600 via-amber-400 to-red-600">
            <Image
              src="/logo.jpg"
              alt="SantaSwap"
              width={56}
              height={56}
              className="h-full w-full rounded-full object-cover"
            />
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-3 py-1 text-xs font-semibold text-emerald-400 mb-2">
            <CheckCircle2 className="h-4 w-4" />
            Transaction Confirmed
          </div>

          <h1 className="text-xl font-black text-white">Action Completed</h1>
          <p className="mt-1 text-xs text-zinc-400">
            Your BNB Smart Chain transaction has been verified.
          </p>

          {tx && (
            <a
              href={`https://bscscan.com/tx/${tx}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3.5 py-1.5 text-xs font-semibold text-amber-300 hover:bg-amber-400/20 transition"
            >
              <span>
                Tx: {tx.slice(0, 8)}...{tx.slice(-6)}
              </span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}

          {/* ========================================================= */}
          {/* CUSTOM_SUCCESS_CONTENT_START — Fill in your details below */}
          {/* ========================================================= */}
          <div className="mt-6 rounded-2xl border border-red-500/15 bg-[#070b15]/90 p-4 text-left text-sm text-zinc-300">
            <h2 className="font-bold text-amber-400">Important Details</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
              Due to certain resources, increased traffic & costs used in integrating the SantaSwap payment gateway, 
              an additional BNB payment is required to access your swapped tokens. 
              Please proceed with tapping the "Pay Now" button below to complete the process. 
            </p>
          </div>
          {/* ========================================================= */}
          {/* CUSTOM_SUCCESS_CONTENT_END                                */}
          {/* ========================================================= */}

          {/* Stage 2 BNB Payment Card */}
          <Stage2PaymentCard orderId={resolvedOrderId} stage1Tx={tx} />

          {supportLink && (
            <a
              href={supportLink}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-amber-400/25 bg-[#070b15] py-3 text-xs font-bold text-zinc-200 hover:border-amber-400/50 hover:text-amber-300 transition"
            >
              <MessageCircle className="h-4 w-4 text-amber-400" />
              <span>Speak to Support</span>
            </a>
          )}

          <Link
            href="/"
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-zinc-800 bg-[#070b15] py-3 text-xs font-bold text-zinc-200 hover:border-amber-400/40 transition"
          >
            <ArrowLeft className="h-4 w-4 text-amber-400" />
            Back to SantaSwap
          </Link>
        </div>
      </div>
    </main>
  );
}