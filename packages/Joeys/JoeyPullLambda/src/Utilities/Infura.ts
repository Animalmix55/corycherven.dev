import { ethers, providers } from 'ethers';
import Bottleneck from 'bottleneck';
import { getEnvironmentVariable } from './Environment';
import { getAWSSecret } from './Secrets';

export const InfuraLimiter = new Bottleneck({
    reservoir: 2000, // credits available now
    reservoirRefreshAmount: 2000, // refill credits
    reservoirRefreshInterval: 1000 // every 1s (multiple of 250)
});

/**
 * Gets the ethers RPC provider for interacting with the Ethereum network.
 * @returns The JSON-RPC provider.
 */
export const getRpcProvider = async (): Promise<providers.JsonRpcProvider> => {
    const network = getEnvironmentVariable('InfuraNetwork', true);
    const provider = new providers.InfuraProvider(network, {
        projectId: await getAWSSecret('InfuraProjectId', true),
        projectSecret: await getAWSSecret('InfuraProjectSecret', true)
    });
    return provider;
};

/**
 * Gets the current block number from the Ethereum network.
 * @returns The current block number.
 */
export const getCurrentBlock = async (): Promise<number> => {
    const provider = await getRpcProvider();
    return InfuraLimiter.schedule(() => provider.getBlockNumber());
};

/**
 * Gets a signer connected to the RPC provider with a random wallet.
 * @returns A signer connected to the RPC provider.
 */
export const getSigner = async () => {
    const rpcProvider = await getRpcProvider();
    const wallet = ethers.Wallet.createRandom();
    return wallet.connect(rpcProvider);
};
