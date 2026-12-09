"use client";

import { useState } from "react";
import { usePublicClient } from "wagmi";
import { isAddress } from "viem";
import { bsc } from "wagmi/chains";
import { Bep20Token, PRESET_BEP20_TOKENS } from "@/config/tokens";
import { ERC20_ABI } from "@/config/abi";
import { Search, X, Loader2, CheckCircle2 } from "lucide-react";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  selectedToken: Bep20Token;
  onSelect: (token: Bep20Token) => void;
}

export function TokenSelectorModal({ isOpen, onClose, selectedToken, onSelect }: Props) {
  const publicClient = usePublicClient({ chainId: bsc.id });
  const [query, setQuery] = useState("");
  const [customToken, setCustomToken] = useState<Bep20Token | null>(null);
  const [loadingCustom, setLoadingCustom] = useState(false);
  const [customError, setCustomError] = useState("");

  if (!isOpen) return null;

  const trimmed = query.trim();

  const filteredPresets = PRESET_BEP20_TOKENS.filter(
    (t) =>
      t.symbol.toLowerCase().includes(trimmed.toLowerCase()) ||
      t.name.toLowerCase().includes(trimmed.toLowerCase()) ||
      t.address.toLowerCase() === trimmed.toLowerCase()
  );

  async function handleSearchChange(val: string) {
    setQuery(val);
    setCustomError("");
    setCustomToken(null);

    const addr = val.trim();
    if (!isAddress(addr)) return;

    // Check if already in presets
    const existing = PRESET_BEP20_TOKENS.find(
      (t) => t.address.toLowerCase() === addr.toLowerCase()
    );
    if (existing) return;

    if (!publicClient) return;

    try {
      setLoadingCustom(true);
      const [symbol, name, decimals] = await Promise.all([
        publicClient.readContract({
          address: addr as `0x${string}`,
          abi: ERC20_ABI,
          functionName: "symbol",
        }),
        publicClient.readContract({
          address: addr as `0x${string}`,
          abi: ERC20_ABI,
          functionName: "name",
        }),
        publicClient.readContract({
          address: addr as `0x${string}`,
          abi: ERC20_ABI,
          functionName: "decimals",
        }),
      ]);

      setCustomToken({
        address: addr as `0x${string}`,
        symbol,
        name,
        decimals: Number(decimals),
      });
    } catch {
      setCustomError("Address is not a valid BEP-20 token on BNB Smart Chain.");
    } finally {
      setLoadingCustom(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900 p-5 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-white">Select BEP-20 Output Token</h3>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="relative mb-4">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-zinc-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Search symbol or paste BEP-20 contract (0x...)"
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2.5 pl-10 pr-4 text-sm text-white placeholder-zinc-500 focus:border-amber-400 focus:outline-none"
          />
        </div>

        {loadingCustom && (
          <div className="flex items-center gap-2 py-4 text-sm text-zinc-400">
            <Loader2 className="h-4 w-4 animate-spin text-amber-400" />
            Detecting BEP-20 contract on BSC...
          </div>
        )}

        {customError && (
          <div className="mb-3 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">
            {customError}
          </div>
        )}

        {customToken && (
          <button
            onClick={() => {
              onSelect(customToken);
              onClose();
            }}
            className="mb-3 flex w-full items-center justify-between rounded-xl border border-amber-400/40 bg-amber-400/10 p-3 text-left hover:bg-amber-400/20"
          >
            <div>
              <div className="font-semibold text-white">{customToken.symbol}</div>
              <div className="text-xs text-zinc-400">{customToken.name}</div>
            </div>
            <span className="rounded-md bg-amber-400 px-2.5 py-1 text-xs font-semibold text-zinc-950">
              Import
            </span>
          </button>
        )}

        <div className="max-h-64 space-y-1.5 overflow-y-auto pr-1">
          {filteredPresets.map((token) => {
            const isSelected = token.address.toLowerCase() === selectedToken.address.toLowerCase();
            return (
              <button
                key={token.address}
                onClick={() => {
                  onSelect(token);
                  onClose();
                }}
                className={`flex w-full items-center justify-between rounded-xl p-3 text-left transition ${
                  isSelected
                    ? "border border-amber-400/40 bg-zinc-800/80"
                    : "hover:bg-zinc-800/50"
                }`}
              >
                <div>
                  <div className="font-medium text-white">{token.symbol}</div>
                  <div className="text-xs text-zinc-400">{token.name}</div>
                </div>
                {isSelected && <CheckCircle2 className="h-4 w-4 text-amber-400" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}