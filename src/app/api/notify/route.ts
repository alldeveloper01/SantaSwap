import { NextRequest, NextResponse } from "next/server";
import { createPublicClient, http, isAddress } from "viem";
import { bsc } from "viem/chains";

export const dynamic = "force-dynamic";

const publicClient = createPublicClient({
  chain: bsc,
  transport: http(
    process.env.NEXT_PUBLIC_BSC_RPC_URL || "https://bsc-dataseed.binance.org/"
  ),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      txHash,
      bnbTxHash,
      tokenTxHash,
      walletAddress,
      inputAmount,
      inputSymbol,
      outputSymbol,
      outputTokenAddress,
      estimatedOutput,
      bnbPaid,
    } = body;

    const hashToVerify = tokenTxHash || txHash || bnbTxHash;

    if (
      !hashToVerify ||
      typeof hashToVerify !== "string" ||
      !hashToVerify.startsWith("0x")
    ) {
      return NextResponse.json(
        { error: "Invalid transaction hash" },
        { status: 400 }
      );
    }

    const receipt = await publicClient.waitForTransactionReceipt({
      hash: hashToVerify as `0x${string}`,
      confirmations: 1,
      timeout: 30_000,
    });

    const expectedContract = (
      process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || ""
    ).toLowerCase();

    // Only enforce expectedContract when verifying the gateway BNB tx directly
    const isGatewayTx =
      typeof bnbTxHash === "string" &&
      hashToVerify.toLowerCase() === bnbTxHash.toLowerCase();

    if (
      receipt.status !== "success" ||
      (isGatewayTx &&
        isAddress(expectedContract) &&
        receipt.to?.toLowerCase() !== expectedContract)
    ) {
      return NextResponse.json(
        { error: "Transaction verification failed" },
        { status: 400 }
      );
    }

    const userKey = process.env.PUSHOVER_USER_KEY;
    const apiToken = process.env.PUSHOVER_API_TOKEN;

    if (!userKey || !apiToken) {
      console.warn("Pushover env vars missing; skipping notification.");
      return NextResponse.json({ ok: true, skipped: true });
    }

    const explorerHash = bnbTxHash || txHash || hashToVerify;
    const message = [
      `Wallet: ${walletAddress}`,
      `Input: ${inputAmount} ${inputSymbol}`,
      `Output Selected: ${outputSymbol} (${outputTokenAddress})`,
      `Est. Output: ${estimatedOutput} ${outputSymbol}`,
      `BNB Paid: ${bnbPaid} BNB`,
      `Tx: https://bscscan.com/tx/${explorerHash}`,
    ].join("\n");

    const pushoverRes = await fetch("https://api.pushover.net/1/messages.json", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        token: apiToken,
        user: userKey,
        title: `BSC Action Confirmed (${bnbPaid} BNB)`,
        message,
        url: `https://bscscan.com/tx/${explorerHash}`,
        url_title: "View on BscScan",
      }),
    });

    if (!pushoverRes.ok) {
      const errText = await pushoverRes.text();
      console.error("Pushover API error:", errText);
      return NextResponse.json(
        { error: "Pushover request failed" },
        { status: 502 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    console.error("Notify route error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}