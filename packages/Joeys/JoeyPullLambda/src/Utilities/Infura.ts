import { providers } from 'ethers';
import Bottleneck from 'bottleneck';
import { getEnvironmentVariable } from './Environment';
import { getJsonSecret } from './Secrets';

interface InfuraSecret {
    secretKey: string;
}

export const InfuraLimiter = new Bottleneck({
    reservoir: 2000, // credits available now
    reservoirRefreshAmount: 2000, // refill credits
    reservoirRefreshInterval: 1000 // every 1s (multiple of 250)
});

/**
 * Gets the RPC URL for connecting to the Ethereum network.
 * @returns The JSON-RPC URL.
 */
export const getRpcUrl = async (): Promise<string> => {
    const secretId = getEnvironmentVariable('InfuraSecretId', true);
    const network = getEnvironmentVariable('InfuraNetwork', true);

    const secret = await getJsonSecret<InfuraSecret>(secretId);
    return `https://${network}.infura.io/v3/${secret.secretKey}`;
};

/**
 * Gets the ethers RPC provider for interacting with the Ethereum network.
 * @returns The JSON-RPC provider.
 */
export const getRpcProvider = async (): Promise<providers.JsonRpcProvider> => {
    const provider = new providers.JsonRpcProvider(await getRpcUrl());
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
