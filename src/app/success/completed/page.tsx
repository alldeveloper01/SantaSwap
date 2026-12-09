import crypto from "crypto";
import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import {
  CheckCircle2,
  XCircle,
  ExternalLink,
  ArrowLeft,
  LifeBuoy,
  ArrowUpRight,
} from "lucide-react";

export const dynamic = "force-dynamic";

interface CompletedSuccessPageProps {
  searchParams: Promise<{ tx?: string; orderId?: string; proof?: string }>;
}

function verifyStage2Proof(proof: string | undefined, expectedTx: string | undefined) {
  if (!proof || !expectedTx) return false;
  const parts = proof.split(".");
  if (parts.length !== 2) return false;
  const [encoded, sig] = parts;

  const secret =
    process.env.STAGE2_SIGNING_SECRET ||
    process.env.PUSHOVER_API_TOKEN ||
    "change-this-secret-in-env";

  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return false;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as {
      txHash?: string;
    };
    return parsed.txHash?.toLowerCase() === expectedTx.toLowerCase();
  } catch {
    return false;
  }
}

export default async function CompletedSuccessPage({
  searchParams,
}: CompletedSuccessPageProps) {
  const { tx, orderId, proof } = await searchParams;

  if (!verifyStage2Proof(proof, tx)) {
    redirect(tx ? `/success?tx=${encodeURIComponent(tx)}` : "/success");
  }

  const isSuccess = (process.env.STATUS || "YES").trim().toUpperCase() === "YES";
  const productLink = process.env.PRODUCT_LINK || "/";
  const supportLink = process.env.SUPPORT_LINK || "/";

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

          {isSuccess ? (
            <>
              {/* Animated Success Check */}
              <div className="relative mx-auto mb-4 flex h-20 w-20 items-center justify-center">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400/20" />
                <span className="absolute inline-flex h-16 w-16 animate-pulse rounded-full bg-emerald-500/20" />
                <div className="relative flex h-14 w-14 items-center justify-center rounded-full border border-emerald-400/50 bg-emerald-500/20 shadow-[0_0_25px_rgba(16,185,129,0.45)]">
                  <CheckCircle2 className="h-8 w-8 text-emerald-400 animate-bounce" />
                </div>
              </div>

              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-3 py-1 text-xs font-semibold text-emerald-400 mb-2">
                Payment Completed
              </div>

              <h1 className="text-xl font-black text-white">All Set!</h1>
              <p className="mt-1 text-xs text-zinc-400">
                Your BNB payment has been verified. Access your item below.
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

              <div className="mt-6 rounded-2xl border border-emerald-500/20 bg-[#070b15]/90 p-4 text-left text-sm text-zinc-300">
                <h2 className="font-bold text-emerald-400">Access Unlocked</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                  {orderId ? `Reference: ${orderId}. ` : ""}
                  Click below to continue to your product.
                </p>

                <a
                  href={productLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-500 py-3 text-xs font-black uppercase tracking-wide text-white shadow-lg hover:opacity-95 transition"
                >
                  <span>Open Product</span>
                  <ArrowUpRight className="h-4 w-4" />
                </a>
              </div>
            </>
          ) : (
            <>
              {/* Animated Error Cross */}
              <div className="relative mx-auto mb-4 flex h-20 w-20 items-center justify-center">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500/20" />
                <span className="absolute inline-flex h-16 w-16 animate-pulse rounded-full bg-red-500/20" />
                <div className="relative flex h-14 w-14 items-center justify-center rounded-full border border-red-500/50 bg-red-500/20 shadow-[0_0_25px_rgba(239,68,68,0.45)]">
                  <XCircle className="h-8 w-8 text-red-400 animate-pulse" />
                </div>
              </div>

              <h1 className="text-xl font-black text-red-400">Error!</h1>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">
                An error occurred, kindly contact support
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

              {/* Contact Support Box */}
              <div className="mt-6 rounded-2xl border border-red-500/25 bg-[#070b15]/90 p-4 text-center">
                <a
                  href={supportLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-red-600 via-amber-500 to-red-600 py-3 text-xs font-black uppercase tracking-wide text-white shadow-lg hover:opacity-95 transition"
                >
                  <LifeBuoy className="h-4 w-4" />
                  <span>Contact support</span>
                </a>
              </div>
            </>
          )}

          <Link
            href="/"
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl border border-zinc-800 bg-[#070b15] py-3 text-xs font-bold text-zinc-200 hover:border-amber-400/40 transition"
          >
            <ArrowLeft className="h-4 w-4 text-amber-400" />
            Back to SantaSwap
          </Link>
        </div>
      </div>
    </main>
  );
}