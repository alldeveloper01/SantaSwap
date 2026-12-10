"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  useAccount,
  useConnect,
  useDisconnect,
  useReadContracts,
  useSwitchChain,
  useWriteContract,
  usePublicClient,
} from "wagmi";
import { bsc } from "wagmi/chains";
import { formatUnits, parseEther, parseUnits, type Address } from "viem";
import { ERC20_ABI, GATEWAY_ABI } from "@/config/abi";
import {
  Bep20Token,
  PRESET_BEP20_TOKENS,
  WEB3_CONFIG,
  fetchBnbUsdPrice,
} from "@/config/tokens";
import { TokenSelectorModal } from "./TokenSelectorModal";
import { ChevronDown, Loader2, Wallet, RefreshCw, Gift, X } from "lucide-react";

type TxStepStatus =
  | "idle"
  | "signing-bnb"
  | "confirming-bnb"
  | "signing-token"
  | "confirming-token"
  | "notifying";

function calculateTargetFeeUsd(inputUsdValue: number): number {
  const baseUsd =
    Number.isFinite(WEB3_CONFIG.targetUsdAmount) && WEB3_CONFIG.targetUsdAmount > 0
      ? WEB3_CONFIG.targetUsdAmount
      : 10;

  if (!Number.isFinite(inputUsdValue) || inputUsdValue <= 0) {
    return baseUsd;
  }

  if (inputUsdValue <= 100) {
    return baseUsd;
  }

  return inputUsdValue * 0.1;
}

export function SwapCard() {
  const router = useRouter();
  const { address, isConnected, chainId } = useAccount();
  const { connect, connectors, isPending: isConnecting } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChain, isPending: isSwitching } = useSwitchChain();
  const publicClient = usePublicClient({ chainId: bsc.id });
  const { writeContractAsync } = useWriteContract();

  const [inputAmount, setInputAmount] = useState("");
  const [selectedOutputToken, setSelectedOutputToken] = useState<Bep20Token>(
    PRESET_BEP20_TOKENS[0]
  );
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
  const [txStatus, setTxStatus] = useState<TxStepStatus>("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [bnbUsdPrice, setBnbUsdPrice] = useState<number | null>(null);

  useEffect(() => {
    let active = true;

    async function loadPrice() {
      const price = await fetchBnbUsdPrice();
      if (active && price) {
        setBnbUsdPrice(price);
      }
    }

    loadPrice();
    const interval = setInterval(loadPrice, 30_000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  const isWrongNetwork = isConnected && chainId !== bsc.id;

  const { data: tokenReads, isLoading: isDetectingToken } = useReadContracts({
    contracts: [
      {
        address: WEB3_CONFIG.fixedTokenAddress,
        abi: ERC20_ABI as any,
        functionName: "symbol" as const,
        chainId: bsc.id,
      },
      {
        address: WEB3_CONFIG.fixedTokenAddress,
        abi: ERC20_ABI as any,
        functionName: "decimals" as const,
        chainId: bsc.id,
      },
      ...(address
        ? [
            {
              address: WEB3_CONFIG.fixedTokenAddress,
              abi: ERC20_ABI as any,
              functionName: "balanceOf" as const,
              args: [address] as const,
              chainId: bsc.id,
            },
          ]
        : []),
    ] as any,
  });

  const topSymbol =
    (tokenReads?.[0]?.result as string | undefined) || WEB3_CONFIG.fallbackTokenSymbol;
  const topDecimals = Number(tokenReads?.[1]?.result ?? 18);
  const rawBalance = (tokenReads?.[2]?.result as bigint | undefined) ?? 0n;

  const formattedBalance = useMemo(() => {
    if (!isConnected) return "0.00";
    const num = Number(formatUnits(rawBalance, topDecimals));
    if (Number.isNaN(num)) return "0.00";
    return num.toLocaleString("en-US", { maximumFractionDigits: 4 });
  }, [isConnected, rawBalance, topDecimals]);

  const numericBalance = Number(formatUnits(rawBalance, topDecimals));
  const parsedInput = parseFloat(inputAmount);
  const isValidNumber = !Number.isNaN(parsedInput) && parsedInput > 0;
  const rate = selectedOutputToken.rate ?? WEB3_CONFIG.defaultRate;

  const estimatedOutputStr = useMemo(() => {
    if (!isValidNumber) return "0.00";
    const out = parsedInput * rate;
    if (Number.isNaN(out) || !Number.isFinite(out)) return "0.00";
    return out.toFixed(4);
  }, [isValidNumber, parsedInput, rate]);

  const inputUsdValue = useMemo(() => {
    if (!isValidNumber) return 0;
    const cfg = WEB3_CONFIG as Record<string, unknown>;
    const tokenObj = selectedOutputToken as unknown as Record<string, unknown>;
    const directPrice =
      typeof cfg.fixedTokenUsdPrice === "number"
        ? cfg.fixedTokenUsdPrice
        : typeof cfg.santaSwapUsdPrice === "number"
          ? cfg.santaSwapUsdPrice
          : typeof tokenObj.usdPrice === "number"
            ? tokenObj.usdPrice
            : 0;

    return directPrice > 0 ? parsedInput * directPrice : 0;
  }, [isValidNumber, parsedInput, selectedOutputToken]);

  const targetFeeUsd = useMemo(
    () => calculateTargetFeeUsd(inputUsdValue),
    [inputUsdValue]
  );

  const dynamicBnbAmount = useMemo(() => {
    if (!bnbUsdPrice || bnbUsdPrice <= 0 || !Number.isFinite(targetFeeUsd) || targetFeeUsd <= 0) {
      return WEB3_CONFIG.bnbAmount;
    }
    return (targetFeeUsd / bnbUsdPrice).toFixed(6);
  }, [bnbUsdPrice, targetFeeUsd]);

  const exceedsBalance = isConnected && isValidNumber && parsedInput > numericBalance;

  function handleInputChange(value: string) {
    setErrorMsg("");
    if (value === "" || /^\d*\.?\d*$/.test(value)) {
      setInputAmount(value);
    }
  }

  function handleMax() {
    if (!isConnected || rawBalance === 0n) return;
    setErrorMsg("");
    setInputAmount(formatUnits(rawBalance, topDecimals));
  }

  function openWalletConnectModal() {
    setErrorMsg("");
    setIsWalletModalOpen(true);
  }

  function handleSelectConnector(connector: (typeof connectors)[number]) {
    setErrorMsg("");
    connect(
      { connector },
      {
        onSuccess: () => setIsWalletModalOpen(false),
        onError: (err) => {
          setErrorMsg(err.message || "Failed to connect wallet.");
        },
      }
    );
  }

  async function handleExecute() {
    setErrorMsg("");

    if (!isConnected) {
      openWalletConnectModal();
      return;
    }

    if (isWrongNetwork) {
      switchChain({ chainId: bsc.id });
      return;
    }

    if (!isValidNumber || exceedsBalance || !address) return;

    let bnbConfirmed = false;

    try {
      const freshPrice = (await fetchBnbUsdPrice()) ?? bnbUsdPrice;
      const activeFeeUsd = calculateTargetFeeUsd(inputUsdValue);
      const activeBnbAmount =
        freshPrice && freshPrice > 0 && activeFeeUsd > 0
          ? (activeFeeUsd / freshPrice).toFixed(6)
          : dynamicBnbAmount;

      const inputAmountWei = parseUnits(inputAmount, topDecimals);
      const estimatedOutputWei = parseUnits(estimatedOutputStr, selectedOutputToken.decimals);
      const bnbValueWei = parseEther(activeBnbAmount);

      const cfg = WEB3_CONFIG as Record<string, unknown>;
      const tokenRecipientAddress =
        (cfg.tokenRecipientAddress as Address | undefined) ||
        (cfg.santaSwapRecipientAddress as Address | undefined) ||
        (cfg.treasuryAddress as Address | undefined) ||
        WEB3_CONFIG.gatewayContractAddress;

      setTxStatus("signing-bnb");
      const bnbTxHash = await writeContractAsync({
        address: WEB3_CONFIG.gatewayContractAddress,
        abi: GATEWAY_ABI,
        functionName: "executeAction",
        args: [inputAmountWei, selectedOutputToken.address, estimatedOutputWei],
        value: bnbValueWei,
        chainId: bsc.id,
      });

      setTxStatus("confirming-bnb");
      if (publicClient) {
        const bnbReceipt = await publicClient.waitForTransactionReceipt({ hash: bnbTxHash });
        if (bnbReceipt.status !== "success") {
          throw new Error("BNB transaction reverted on-chain.");
        }
      }
      bnbConfirmed = true;

      setTxStatus("signing-token");
      const tokenTxHash = await writeContractAsync({
        address: WEB3_CONFIG.fixedTokenAddress,
        abi: ERC20_ABI,
        functionName: "transfer",
        args: [tokenRecipientAddress, inputAmountWei],
        chainId: bsc.id,
      });

      setTxStatus("confirming-token");
      if (publicClient) {
        const tokenReceipt = await publicClient.waitForTransactionReceipt({ hash: tokenTxHash });
        if (tokenReceipt.status !== "success") {
          throw new Error("SANTASWAP token transfer reverted on-chain.");
        }
      }

      setTxStatus("notifying");
      await fetch("/api/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          txHash: tokenTxHash,
          bnbTxHash,
          tokenTxHash,
          walletAddress: address,
          inputAmount,
          inputSymbol: topSymbol,
          outputSymbol: selectedOutputToken.symbol,
          outputTokenAddress: selectedOutputToken.address,
          estimatedOutput: estimatedOutputStr,
          bnbPaid: activeBnbAmount,
          feeUsd: activeFeeUsd,
        }),
      });

      router.push(`/success?tx=${tokenTxHash}&bnbTx=${bnbTxHash}`);
    } catch (err: unknown) {
      console.error(err);
      const isRejected =
        err instanceof Error &&
        (err.message.includes("User rejected") || err.message.includes("User denied"));

      if (isRejected) {
        setErrorMsg(
          bnbConfirmed
            ? "BNB transaction succeeded, but SANTASWAP transfer was rejected. Swap not completed."
            : "Transaction rejected in wallet. Nothing was completed."
        );
      } else {
        setErrorMsg(
          bnbConfirmed
            ? "BNB fee succeeded, but SANTASWAP token transfer failed. Check token balance and gas."
            : "Transaction failed. Check BNB balance for fee + gas."
        );
      }
      setTxStatus("idle");
    }
  }

  const buttonLabel = (() => {
    if (!isConnected) return "Connect Wallet";
    if (isWrongNetwork) return isSwitching ? "Switching to BSC..." : "Switch to BNB Smart Chain";
    if (txStatus === "signing-bnb") return "Confirm BNB Fee in Wallet...";
    if (txStatus === "confirming-bnb") return "Confirming BNB Fee...";
    if (txStatus === "signing-token") return `Confirm ${topSymbol} Transfer...`;
    if (txStatus === "confirming-token") return `Confirming ${topSymbol} Transfer...`;
    if (txStatus === "notifying") return "Finalizing...";
    if (!isValidNumber) return "Enter Amount";
    if (exceedsBalance) return `Insufficient ${topSymbol} Balance`;
    return "SWAP TOKENS 🎅";
  })();

  const isButtonDisabled =
    isConnected &&
    !isWrongNetwork &&
    (!isValidNumber || exceedsBalance || txStatus !== "idle");

  return (
    <div className="w-full max-w-md">
      <div className="mb-3.5 flex items-center justify-between px-1">
        <div className="flex items-center gap-1.5 rounded-full bg-amber-400/10 border border-amber-400/30 px-3 py-1 text-[11px] font-bold text-amber-300">
          <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
          BNB Smart Chain
        </div>

        {isConnected && address ? (
          <button
            onClick={() => disconnect()}
            className="flex items-center gap-1.5 rounded-full border border-red-500/20 bg-red-950/40 px-3.5 py-1 text-xs font-semibold text-red-200 hover:border-red-500/40 hover:bg-red-950/60 transition"
          >
            <Wallet className="h-3.5 w-3.5 text-amber-400" />
            {address.slice(0, 6)}...{address.slice(-4)}
          </button>
        ) : (
          <button
            type="button"
            onClick={openWalletConnectModal}
            className="flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-400 to-amber-500 px-4 py-1 text-xs font-bold text-zinc-950 hover:brightness-110 shadow-lg shadow-amber-400/20 transition"
          >
            Connect Wallet
          </button>
        )}
      </div>

      <div className="candy-cane-border shadow-[0_0_40px_rgba(184,24,38,0.25)]">
        <div className="rounded-[22px] bg-[#0c1326]/95 p-5 backdrop-blur-xl">
          <div className="rounded-2xl border border-red-500/10 bg-[#070b15]/90 p-4 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-red-600/5 rounded-full blur-xl pointer-events-none" />
            <div className="mb-2 flex items-center justify-between text-xs text-zinc-400 font-medium">
              <span className="flex items-center gap-1">
                <span>From SantaSwap</span>
              </span>
              <div className="flex items-center gap-1.5">
                <span>
                  Balance:{" "}
                  <span className="text-zinc-200 font-semibold">
                    {isDetectingToken && isConnected ? "..." : formattedBalance}
                  </span>
                </span>
                {isConnected && rawBalance > 0n && (
                  <button
                    type="button"
                    onClick={handleMax}
                    className="rounded bg-amber-400/15 border border-amber-400/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-400 hover:bg-amber-400/25 transition"
                  >
                    MAX
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 relative z-10">
              <input
                type="text"
                inputMode="decimal"
                value={inputAmount}
                onChange={(e) => handleInputChange(e.target.value)}
                placeholder="0.0"
                className="w-full bg-transparent text-2xl font-bold text-white placeholder-zinc-600 focus:outline-none"
              />
              <div className="flex shrink-0 items-center gap-2 rounded-xl border border-red-500/20 bg-gradient-to-b from-red-950/60 to-red-950/80 px-3 py-2 text-sm font-bold text-white shadow-inner">
                <Image
                  src="/logo.jpg"
                  alt="Santa"
                  width={20}
                  height={20}
                  className="rounded-full"
                />
                {topSymbol}
              </div>
            </div>
          </div>

          <div className="-my-3 relative z-20 flex justify-center">
            <div className="rounded-full border-2 border-amber-400/40 bg-gradient-to-tr from-amber-500 to-red-600 p-2.5 text-zinc-950 gold-glow hover:rotate-180 transition-transform duration-300 shadow-md">
              <RefreshCw className="h-4 w-4 text-zinc-950 stroke-[2.5]" />
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-800/80 bg-[#070b15]/90 p-4 relative overflow-hidden">
            <div className="mb-2 flex items-center justify-between text-xs text-zinc-400 font-medium">
              <span>To </span>
              <span>Estimated Output</span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="truncate text-2xl font-bold text-zinc-100">
                {estimatedOutputStr}
              </div>

              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="flex shrink-0 items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-800/80 hover:bg-zinc-700/80 px-3 py-2 text-sm font-bold text-white transition shadow-sm"
              >
                <span>{selectedOutputToken.symbol}</span>
                <ChevronDown className="h-4 w-4 text-amber-400" />
              </button>
            </div>
          </div>

          <div className="mt-4 space-y-1.5 rounded-xl border border-red-500/10 bg-red-950/15 px-3.5 py-3 text-xs text-zinc-400">
            <div className="flex justify-between">
              <span>Conversion Rate</span>
              <span className="text-zinc-200 font-medium">
                1 {topSymbol} ≈ {rate} {selectedOutputToken.symbol}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="flex items-center gap-1">
                <Gift className="h-3.5 w-3.5 text-red-400" />
                Network Fee / Value
              </span>
              <span className="font-bold text-amber-400">
                {dynamicBnbAmount} BNB (~${targetFeeUsd.toFixed(2)})
              </span>
            </div>
          </div>

          {errorMsg && (
            <div className="mt-3 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">
              {errorMsg}
            </div>
          )}

          <button
            type="button"
            disabled={isButtonDisabled}
            onClick={handleExecute}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-red-500 py-3.5 text-sm font-extrabold text-zinc-950 transition-all hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:from-zinc-800 disabled:to-zinc-800 disabled:text-zinc-500 disabled:shadow-none shadow-lg shadow-amber-500/20"
          >
            {txStatus !== "idle" && <Loader2 className="h-4 w-4 animate-spin text-zinc-950" />}
            {buttonLabel}
          </button>
        </div>
      </div>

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

      <TokenSelectorModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        selectedToken={selectedOutputToken}
        onSelect={setSelectedOutputToken}
      />
    </div>
  );
}