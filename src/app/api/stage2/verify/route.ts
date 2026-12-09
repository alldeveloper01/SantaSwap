import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { createPublicClient, formatEther, http, isAddress } from "viem";
import { bsc } from "viem/chains";

export const dynamic = "force-dynamic";

const publicClient = createPublicClient({
  chain: bsc,
  transport: http(
    process.env.NEXT_PUBLIC_BSC_RPC_URL || "https://bsc-dataseed.binance.org/"
  ),
});

function signStage2Proof(payload: { txHash: string; orderId?: string }) {
  const secret =
    process.env.STAGE2_SIGNING_SECRET ||
    process.env.PUSHOVER_API_TOKEN ||
    "change-this-secret-in-env";
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", secret)
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export async function POST(req: NextRequest) {
  try {
    const { txHash, walletAddress, orderId, stage1Tx } = await req.json();

    if (!txHash || typeof txHash !== "string" || !txHash.startsWith("0x")) {
      return NextResponse.json({ error: "Invalid transaction hash" }, { status: 400 });
    }

    const receipt = await publicClient.waitForTransactionReceipt({
      hash: txHash as `0x${string}`,
      confirmations: 1,
      timeout: 30_000,
    });

    const tx = await publicClient.getTransaction({
      hash: txHash as `0x${string}`,
    });

    const expectedContract = (
      process.env.STAGE2_CONTRACT_ADDRESS ||
      process.env.NEXT_PUBLIC_CONTRACT_ADDRESS ||
      ""
    ).toLowerCase();

    if (
      receipt.status !== "success" ||
      (isAddress(expectedContract) && receipt.to?.toLowerCase() !== expectedContract)
    ) {
      return NextResponse.json(
        { error: "Transaction verification failed" },
        { status: 400 }
      );
    }

    const usdAmount = Number(
      process.env.STAGE2_CHARGE_USD || process.env.NEXT_PUBLIC_STAGE2_CHARGE_USD || 0
    );
    const bnbPaid = Number(formatEther(tx.value)).toFixed(6);

    const userKey = process.env.PUSHOVER_USER_KEY;
    const apiToken = process.env.PUSHOVER_API_TOKEN;

    if (userKey && apiToken) {
      const lines = [
        orderId ? `Order: ${orderId}` : null,
        walletAddress ? `Wallet: ${walletAddress}` : `From: ${tx.from}`,
        usdAmount > 0
          ? `Charge: $${usdAmount.toFixed(2)} (${bnbPaid} BNB)`
          : `BNB Paid: ${bnbPaid} BNB`,
        stage1Tx ? `Stage 1 Tx: ${stage1Tx}` : null,
        `Stage 2 Tx: https://bscscan.com/tx/${txHash}`,
      ].filter(Boolean);

      const pushoverRes = await fetch("https://api.pushover.net/1/messages.json", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          token: apiToken,
          user: userKey,
          title: `Stage 2 Payment Confirmed (${bnbPaid} BNB)`,
          message: lines.join("\n"),
          url: `https://bscscan.com/tx/${txHash}`,
          url_title: "View on BscScan",
        }),
      });

      if (!pushoverRes.ok) {
        const errText = await pushoverRes.text();
        console.error("Pushover API error:", errText);
        return NextResponse.json({ error: "Pushover request failed" }, { status: 502 });
      }
    }

    const proof = signStage2Proof({ txHash, orderId });
    const params = new URLSearchParams({
      tx: txHash,
      proof,
    });
    if (orderId) params.set("orderId", orderId);

    return NextResponse.json({
      ok: true,
      redirectTo: `/success/completed?${params.toString()}`,
    });
  } catch (err: unknown) {
    console.error("Stage 2 verify error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}