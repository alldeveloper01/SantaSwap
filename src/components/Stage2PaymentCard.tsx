"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  useAccount,
  useConnect,
  useSendTransaction,
  useSwitchChain,
} from "wagmi";
import { bsc } from "wagmi/chains";
import { parseEther } from "viem";
import { Sparkles, Loader2, X } from "lucide-react";

interface QuoteResponse {
  usdAmount: number;
  bnbUsdPrice: number;
  bnbAmount: string;
  contractAddress: string;
}

export default function Stage2PaymentCard({
  orderId,
  stage1Tx,
}: {
  orderId: string;
  stage1Tx?: string;
}) {
  const router = useRouter();
  const { address, isConnected, chainId } = useAccount();
  const { connect, connectors, isPending: isConnecting } = useConnect();
  const { switchChainAsync, isPending: isSwitching } = useSwitchChain();
  const { sendTransactionAsync } = useSendTransaction();

  const [quote, setQuote] = useState<QuoteResponse | null>(null);
  const [loadingQuote, setLoadingQuote] = useState(true);
  const [paying, setPaying] = useState(false);
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function fetchQuote() {
      try {
        setLoadingQuote(true);
        const res = await fetch("/api/stage2/quote", { cache: "no-store" });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not load payment amount");
        if (active) setQuote(data);
      } catch (err: unknown) {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load price");
        }
      } finally {
        if (active) setLoadingQuote(false);
      }
    }
    fetchQuote();
    return () => {
      active = false;
    };
  }, []);

  function handleSelectConnector(connector: (typeof connectors)[number]) {
    setError("");
    connect(
      { connector },
      {
        onSuccess: () => setIsWalletModalOpen(false),
        onError: (err) => {
          setError(err.message || "Failed to connect wallet.");
        },
      }
    );
  }

  async function handlePayNow() {
    if (!quote) return;
    setError("");
    setStatus("");

    if (!isConnected || !address) {
      setIsWalletModalOpen(true);
      return;
    }

    setPaying(true);

    try {
      if (chainId !== bsc.id) {
        setStatus("Switching network to BNB Smart Chain...");
        await switchChainAsync({ chainId: bsc.id });
      }

      setStatus("Approve the BNB transaction in your wallet...");
      const txHash = await sendTransactionAsync({
        to: quote.contractAddress as `0x${string}`,
        value: parseEther(quote.bnbAmount),
        chainId: bsc.id,
      });

      setStatus("Verifying payment & sending Pushover alert...");
      const verifyRes = await fetch("/api/stage2/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId,
          walletAddress: address,
          txHash,
          stage1Tx,
        }),
      });
      const verifyData = await verifyRes.json();
      if (!verifyRes.ok) {
        throw new Error(verifyData.error || "Payment verification failed");
      }

      router.push(verifyData.redirectTo);
    } catch (err: unknown) {
      const msg =
        (err as { shortMessage?: string; message?: string })?.shortMessage ||
        (err instanceof Error ? err.message : "Transaction cancelled or failed");
      setError(msg);
      setStatus("");
    } finally {
      setPaying(false);
    }
  }

  return (
    <div className="mt-4 rounded-2xl border border-amber-400/25 bg-[#070b15]/95 p-4 text-left">
      <div className="flex items-center justify-between text-xs text-zinc-400">
        <span>Additional Step Amount</span>
        <span className="font-semibold text-amber-300">
          {loadingQuote || !quote
            ? "Loading..."
            : `~$${Number(quote.usdAmount).toFixed(2)} USD`}
        </span>
      </div>

      {quote && (
        <div className="mt-1.5 flex items-center justify-between text-xs text-zinc-400">
          <span>BNB Charge (BNB Smart Chain)</span>
          <span className="font-bold text-white">
            {quote.bnbAmount} BNB{" "}
            <span className="font-normal text-zinc-500">
              (@ ${Number(quote.bnbUsdPrice).toFixed(2)})
            </span>
          </span>
        </div>
      )}

      <button
        type="button"
        onClick={handlePayNow}
        disabled={loadingQuote || !quote || paying || isSwitching}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-red-600 via-amber-500 to-red-600 py-3 text-xs font-black uppercase tracking-wide text-white shadow-lg hover:opacity-95 disabled:opacity-50 disabled:cursor-not-allowed transition"
      >
        {paying || isSwitching ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            {isSwitching ? "Switching to BSC..." : "Processing BNB Payment..."}
          </>
        ) : (
          <>
            <Sparkles className="h-4 w-4" />
            {!isConnected
              ? "Connect Wallet to Pay"
              : quote
                ? `Pay $${Number(quote.usdAmount).toFixed(2)} Now`
                : "Pay Now"}
          </>
        )}
      </button>

      {status && (
        <p className="mt-2.5 text-center text-xs font-medium text-amber-300">
          {status}
        </p>
      )}
      {error && (
        <p className="mt-2.5 text-center text-xs font-medium text-red-400">
          {error}
        </p>
      )}

      {isWalletModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-amber-400/25 bg-[#0c1326] p-5 text-white shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-amber-300">Connect Wallet</h3>
              <button
                type="button"
                onClick={() => setIsWalletModalOpen(false)}
                className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              {connectors.map((connector) => {
                const label =
                  connector.id === "walletConnect"
                    ? "WalletConnect (Mobile / iOS Wallets)"
                    : connector.name;

                return (
                  <button
                    key={connector.uid}
                    type="button"
                    disabled={isConnecting}
                    onClick={() => handleSelectConnector(connector)}
                    className="flex w-full items-center justify-between rounded-xl border border-zinc-700/80 bg-[#070b15] px-4 py-3 text-left text-sm font-semibold text-zinc-100 hover:border-amber-400/50 hover:bg-zinc-900 transition disabled:opacity-50"
                  >
                    <span>{label}</span>
                    {isConnecting && <Loader2 className="h-4 w-4 animate-spin text-amber-400" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}