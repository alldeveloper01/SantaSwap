import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

async function getLiveBnbUsdPrice(): Promise<number> {
  const res = await fetch(
    "https://api.coingecko.com/api/v3/simple/price?ids=binancecoin&vs_currencies=usd",
    { cache: "no-store" }
  );
  if (!res.ok) {
    throw new Error("Failed to fetch live BNB/USD price");
  }
  const data = await res.json();
  const price = Number(data?.binancecoin?.usd);
  if (!price || price <= 0) {
    throw new Error("Invalid BNB/USD price returned");
  }
  return price;
}

export async function GET() {
  try {
    const rawUsd =
      process.env.STAGE2_CHARGE_USD || process.env.NEXT_PUBLIC_STAGE2_CHARGE_USD;
    const usdAmount = Number(rawUsd);

    if (!usdAmount || usdAmount <= 0) {
      return NextResponse.json(
        { error: "STAGE2_CHARGE_USD is not set or invalid in .env" },
        { status: 500 }
      );
    }

    const contractAddress =
      process.env.STAGE2_CONTRACT_ADDRESS ||
      process.env.NEXT_PUBLIC_CONTRACT_ADDRESS;

    if (!contractAddress) {
      return NextResponse.json(
        { error: "Contract address is not set in .env" },
        { status: 500 }
      );
    }

    const bnbUsdPrice = await getLiveBnbUsdPrice();
    const bnbAmount = (usdAmount / bnbUsdPrice).toFixed(6);

    return NextResponse.json({
      usdAmount,
      bnbUsdPrice,
      bnbAmount,
      contractAddress,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to build quote" },
      { status: 500 }
    );
  }
}