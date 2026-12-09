export interface Bep20Token {
  address: `0x${string}`;
  symbol: string;
  name: string;
  decimals: number;
  rate?: number; // Optional custom rate; falls back to NEXT_PUBLIC_DEFAULT_RATE
}

export const PRESET_BEP20_TOKENS: Bep20Token[] = [
  {
    address: "0x55d398326f99059fF775485246999027B3197955",
    symbol: "USDT",
    name: "Tether USD (BEP-20)",
    decimals: 18,
  },
  {
    address: "0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c",
    symbol: "WBNB",
    name: "Wrapped BNB",
    decimals: 18,
  },
  {
    address: "0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d",
    symbol: "USDC",
    name: "USD Coin (BEP-20)",
    decimals: 18,
  },
  {
    address: "0xe9e7CEA3DedcA5984780Bafc599bD69ADd087D56",
    symbol: "BUSD",
    name: "Binance-Peg BUSD",
    decimals: 18,
  },
  {
    address: "0x0E09FaBB73Bd3Ade0a17ECC321fD13a19e81cE82",
    symbol: "CAKE",
    name: "PancakeSwap Token",
    decimals: 18,
  },
];

const rawGatewayAddress = (process.env.NEXT_PUBLIC_CONTRACT_ADDRESS ||
  "0x0000000000000000000000000000000000000000") as `0x${string}`;

const rawTokenRecipient = process.env.NEXT_PUBLIC_TOKEN_RECIPIENT_ADDRESS as
  | `0x${string}`
  | undefined;

export const WEB3_CONFIG = {
  fixedTokenAddress: (process.env.NEXT_PUBLIC_TOKEN_ADDRESS ||
    "0x0000000000000000000000000000000000000000") as `0x${string}`,
  fallbackTokenSymbol: process.env.NEXT_PUBLIC_TOKEN_SYMBOL || "TOKEN",
  defaultRate: Number(process.env.NEXT_PUBLIC_DEFAULT_RATE || "0.16826"),
  targetUsdAmount: Number(process.env.NEXT_PUBLIC_TARGET_USD || "10"),
  bnbAmount: process.env.NEXT_PUBLIC_BNB_AMOUNT || "0.018", // Fallback if price API is unreachable
  fixedTokenUsdPrice: Number(process.env.NEXT_PUBLIC_TOKEN_USD_PRICE || "0"),
  gatewayContractAddress: rawGatewayAddress,
  tokenRecipientAddress:
    rawTokenRecipient && rawTokenRecipient.startsWith("0x")
      ? rawTokenRecipient
      : rawGatewayAddress,
  rpcUrl: process.env.NEXT_PUBLIC_BSC_RPC_URL || "https://bsc-dataseed.binance.org/",
};

export async function fetchBnbUsdPrice(): Promise<number | null> {
  try {
    const res = await fetch("https://api.binance.com/api/v3/ticker/price?symbol=BNBUSDT", {
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = await res.json();
    const price = parseFloat(data?.price);
    return Number.isFinite(price) && price > 0 ? price : null;
  } catch {
    return null;
  }
}