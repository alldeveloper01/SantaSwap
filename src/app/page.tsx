import { MessageCircle } from "lucide-react";
import { SwapCard } from "@/components/SwapCard";

export default function HomePage() {
  const supportLink = (
    process.env.SUPPORT_LINK ||
    process.env.NEXT_PUBLIC_SUPPORT_LINK ||
    ""
  ).trim();

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="festive-aurora" aria-hidden="true" />
      <div className="snow-bg" aria-hidden="true" />

      {/* Subtle faded background logo watermark */}
      <div
        className="pointer-events-none fixed inset-0 z-[1] flex items-center justify-center overflow-hidden"
        aria-hidden="true"
      >
        <img
          src="/logo.jpg"
          alt=""
          className="h-[340px] w-[340px] sm:h-[460px] sm:w-[460px] rounded-full object-cover opacity-[0.07] blur-[1px] select-none scale-110"
        />
      </div>

      <main className="relative z-10 flex min-h-screen flex-col items-center justify-center p-4">
        <div className="flex w-full max-w-md flex-col items-center">
          <SwapCard />

          {supportLink && (
            <a
              href={supportLink}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-amber-400/25 bg-[#0c1326]/95 py-3 text-xs font-bold text-zinc-200 hover:border-amber-400/50 hover:text-amber-300 transition"
            >
              <MessageCircle className="h-4 w-4 text-amber-400" />
              <span>Speak to Support</span>
            </a>
          )}
        </div>
      </main>
    </div>
  );
}