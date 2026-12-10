import { SwapCard } from "@/components/SwapCard";

export default function HomePage() {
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
        <SwapCard />
      </main>
    </div>
  );
}