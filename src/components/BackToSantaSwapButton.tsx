"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, AlertTriangle } from "lucide-react";

const PENDING_STAGE2_STORAGE_KEY = "santaswap_pending_stage2";

export default function BackToSantaSwapButton() {
  const router = useRouter();
  const [showWarning, setShowWarning] = useState(false);

  const handleConfirmBack = () => {
    try {
      window.localStorage.removeItem(PENDING_STAGE2_STORAGE_KEY);
    } catch {
      // Ignore storage access errors
    }
    setShowWarning(false);
    router.push("/");
  };

  return (
    <div className="mt-3 w-full text-left">
      {!showWarning ? (
        <button
          type="button"
          onClick={() => setShowWarning(true)}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-zinc-800 bg-[#070b15] py-3 text-xs font-bold text-zinc-200 hover:border-amber-400/40 transition cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4 text-amber-400" />
          <span>Back to SantaSwap</span>
        </button>
      ) : (
        <div
          role="alertdialog"
          aria-live="assertive"
          className="rounded-2xl border border-red-500/40 bg-[#140910]/95 p-4 text-xs text-zinc-200 shadow-lg"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
            <div className="space-y-1.5 leading-relaxed">
              <p className="font-bold text-red-300">
                Warning: Going back will terminate the process
              </p>
              <p className="text-zinc-300">
                Debited tokens already cannot be refunded. If you&apos;re closing
                the page for a need to top up, simply click the{" "}
                <span className="font-semibold text-white">X</span> button above
                rather than this.
              </p>
            </div>
          </div>

          <div className="mt-3.5 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowWarning(false)}
              className="flex-1 rounded-xl border border-zinc-700 bg-[#0c1326] py-2.5 text-xs font-bold text-zinc-200 hover:border-zinc-500 transition cursor-pointer"
            >
              Stay Here
            </button>
            <button
              type="button"
              onClick={handleConfirmBack}
              className="flex-1 rounded-xl border border-red-500/50 bg-red-600/90 py-2.5 text-xs font-bold text-white hover:bg-red-600 transition cursor-pointer"
            >
              Terminate &amp; Go Back
            </button>
          </div>
        </div>
      )}
    </div>
  );
}