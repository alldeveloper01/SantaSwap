import { http, createConfig } from 'wagmi';
import { bsc } from 'wagmi/chains';
import { injected, walletConnect } from 'wagmi/connectors';

const projectId = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || '';

export const config = createConfig({
  chains: [bsc],
  connectors: [
    injected(),
    ...(projectId
      ? [
          walletConnect({
            projectId,
            showQrModal: true,
            metadata: {
              name: "SantaSwap",
              description: "SantaSwap DApp",
              url: "https://santaswap.stakenexo.com",
              icons: ["https://santaswap.stakenexo.com/logo.jpg"],
            },
          }),
        ]
      : []),
  ],
  transports: {
    [bsc.id]: http(
      process.env.NEXT_PUBLIC_BSC_RPC_URL || 'https://bsc-dataseed.binance.org/'
    ),
  },
  ssr: true,
});
export const wagmiConfig = config;