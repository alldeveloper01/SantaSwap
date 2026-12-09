import hre from "hardhat";
import * as dotenv from "dotenv";

const { ethers } = hre;

dotenv.config({ path: ".env.local" });

async function main() {
  const [deployer] = await ethers.getSigners();
  if (!deployer) {
    throw new Error("No deployer account found. Check DEPLOYER_PRIVATE_KEY in .env.local");
  }

  const treasury = process.env.TREASURY_ADDRESS || deployer.address;
  const bnbAmount = process.env.NEXT_PUBLIC_BNB_AMOUNT || "0.018";
  const requiredFeeWei = ethers.parseEther(bnbAmount);

  console.log("Deploying TokenActionGateway with account:", deployer.address);
  console.log("Treasury address:", treasury);
  console.log("Initial requiredFee (BNB):", bnbAmount);

  const Gateway = await ethers.getContractFactory("TokenActionGateway");
  const gateway = await Gateway.deploy(treasury, requiredFeeWei);
  await gateway.waitForDeployment();

  const deployedAddress = await gateway.getAddress();
  console.log("\n✅ TokenActionGateway deployed to:", deployedAddress);
  console.log(`Add to Vercel Env -> NEXT_PUBLIC_CONTRACT_ADDRESS=${deployedAddress}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});