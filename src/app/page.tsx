import { SwapCard } from "@/components/SwapCard";

export default function HomePage() {
  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="festive-aurora" aria-hidden="true" />
      <div className="snow-bg" aria-hidden="true" />

      <main className="relative z-10 flex min-h-screen flex-col items-center justify-center p-4">
        <SwapCard />
      </main>
    </div>
  );
}