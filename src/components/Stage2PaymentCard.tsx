"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  useAccount,
  useSwitchChain,
  useWriteContract,
  usePublicClient,
} from "wagmi";
import { bsc } from "wagmi/chains";
import { parseEther } from "viem";
import { useAppKit } from "@reown/appkit/react";
import { GATEWAY_ABI } from "@/config/abi";
import { PRESET_BEP20_TOKENS, WEB3_CONFIG } from "@/config/tokens";
import { Sparkles, Loader2, RefreshCw } from "lucide-react";

interface QuoteResponse {
  usdAmount: number;
  bnbUsdPrice: number;
  bnbAmount: string;
  contractAddress: string;
}

const SESSION_STORAGE_KEY = "santaswap_stage2_context";
const PENDING_STAGE2_KEY = "santaswap_pending_stage2";

export default function Stage2PaymentCard({
  orderId,
  stage1Tx,
}: {
  orderId: string;
  stage1Tx?: string;
}) {
  const router = useRouter();
  const { open } = useAppKit();
  const { address, isConnected, chainId } = useAccount();
  const { switchChainAsync, isPending: isSwitching } = useSwitchChain();
  const publicClient = usePublicClient({ chainId: bsc.id });
  const { writeContractAsync } = useWriteContract();

  const [resolvedContext, setResolvedContext] = useState<{
    orderId: string;
    stage1Tx?: string;
  }>({ orderId, stage1Tx });

  const [quote, setQuote] = useState<QuoteResponse | null>(null);
  const [loadingQuote, setLoadingQuote] = useState(true);
  const [paying, setPaying] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      if (orderId || stage1Tx) {
        const nextCtx = {
          orderId: orderId || stage1Tx || "ORDER-DEFAULT",
          stage1Tx,
        };
        sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(nextCtx));
        localStorage.setItem(
          PENDING_STAGE2_KEY,
          JSON.stringify({
            ...nextCtx,
            tx: stage1Tx || orderId,
            createdAt: Date.now(),
          })
        );
        setResolvedContext(nextCtx);
        return;
      }

      const rawSession = sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (rawSession) {
        const parsed = JSON.parse(rawSession) as {
          orderId?: string;
          stage1Tx?: string;
        };
        setResolvedContext({
          orderId: parsed.orderId || parsed.stage1Tx || "ORDER-DEFAULT",
          stage1Tx: parsed.stage1Tx,
        });
        return;
      }

      const rawLocal = localStorage.getItem(PENDING_STAGE2_KEY);
      if (rawLocal) {
        const parsed = JSON.parse(rawLocal) as {
          orderId?: string;
          stage1Tx?: string;
          tx?: string;
        };
        setResolvedContext({
          orderId:
            parsed.orderId || parsed.stage1Tx || parsed.tx || "ORDER-DEFAULT",
          stage1Tx: parsed.stage1Tx || parsed.tx,
        });
      }
    } catch {
      // Ignore storage access errors
    }
  }, [orderId, stage1Tx]);

  const loadQuote = useCallback(async (showSpinner = true) => {
    try {
      if (showSpinner) setLoadingQuote(true);
      setError("");
      const res = await fetch("/api/stage2/quote", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not load payment amount");
      setQuote(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load price");
    } finally {
      if (showSpinner) setLoadingQuote(false);
    }
  }, []);

  useEffect(() => {
    loadQuote(true);
  }, [loadQuote]);

  async function handlePayNow() {
    if (!quote) return;
    setError("");
    setStatus("");

    if (!isConnected || !address) {
      await open();
      return;
    }

    const numericBnb = Number(quote.bnbAmount);
    if (!Number.isFinite(numericBnb) || numericBnb <= 0) {
      setError("Invalid BNB quote (0 BNB). Check STAGE2_CHARGE_USD in .env.");
      return;
    }

    const targetGateway =
      (quote.contractAddress as `0x${string}`) || WEB3_CONFIG.gatewayContractAddress;
    const outputTokenAddress =
      PRESET_BEP20_TOKENS[0]?.address || WEB3_CONFIG.fixedTokenAddress;
    const bnbValueWei = parseEther(quote.bnbAmount);

    setPaying(true);

    try {
      if (chainId !== bsc.id) {
        setStatus("Switching network to BNB Smart Chain...");
        await switchChainAsync({ chainId: bsc.id });
      }

      setStatus("Approve the BNB payment in your wallet...");
      const txHash = await writeContractAsync({
        address: targetGateway,
        abi: GATEWAY_ABI,
        functionName: "executeAction",
        args: [bnbValueWei, outputTokenAddress, bnbValueWei],
        value: bnbValueWei,
        chainId: bsc.id,
      });

      setStatus("Confirming transaction on BSC...");
      if (publicClient) {
        const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
        if (receipt.status !== "success") {
          throw new Error("Stage 2 BNB transaction reverted on-chain.");
        }
      }

      setStatus("Verifying payment & sending Pushover alert...");
      const verifyRes = await fetch("/api/stage2/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: resolvedContext.orderId,
          walletAddress: address,
          txHash,
          stage1Tx: resolvedContext.stage1Tx,
        }),
      });
      const verifyData = await verifyRes.json();
      if (!verifyRes.ok) {
        throw new Error(verifyData.error || "Payment verification failed");
      }

      try {
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
        localStorage.removeItem(PENDING_STAGE2_KEY);
      } catch {
        // Ignore storage access errors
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
        <div className="flex items-center gap-2">
          <span className="font-semibold text-amber-300">
            {loadingQuote || !quote
              ? "Loading..."
              : `~$${Number(quote.usdAmount).toFixed(2)} USD`}
          </span>
          <button
            type="button"
            onClick={() => loadQuote(true)}
            disabled={loadingQuote || paying || isSwitching}
            title="Refresh BNB quote"
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900/90 px-2 py-0.5 text-[11px] font-medium text-zinc-300 hover:border-amber-400/40 hover:text-amber-300 disabled:opacity-50 transition"
          >
            <RefreshCw className={`h-3 w-3 ${loadingQuote ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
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
    </div>
  );
}