import { http, createConfig } from "wagmi";
import { bsc } from "wagmi/chains";
import { injected } from "wagmi/connectors";
import { WEB3_CONFIG } from "./tokens";

export const wagmiConfig = createConfig({
  chains: [bsc],
  connectors: [injected()],
  transports: {
    [bsc.id]: http(WEB3_CONFIG.rpcUrl),
  },
  ssr: true,
});