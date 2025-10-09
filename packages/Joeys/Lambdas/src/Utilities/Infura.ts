import { BaseContract, ethers, providers } from 'ethers';
import Bottleneck from 'bottleneck';
import { ConnectionInfo } from 'ethers/lib/utils';
import { getEnvironmentVariable } from './Environment';
import { getAWSSecret } from './Secrets';
import { TypedEvent, TypedEventFilter } from '../Typechain/common';

export const InfuraLimiter = new Bottleneck({
    reservoir: 2000, // credits available now
    reservoirRefreshAmount: 2000, // refill credits
    reservoirRefreshInterval: 1000 // every 1s (multiple of 250)
});

class WrappedInfuraProvider extends providers.InfuraProvider {
    // inject a referrer header to avoid 403 from Infura
    static getUrl(
        network: ethers.providers.Network,
        apiKey: unknown
    ): ConnectionInfo {
        const referrer = getEnvironmentVariable('InfuraReferrer', true);
        const url = super.getUrl(network, apiKey);
        url.fetchOptions = {
            ...url.fetchOptions,
            referrer
        };
        return url;
    }
}

let rpcProviderCache: providers.JsonRpcProvider | null = null;
/**
 * Gets the ethers RPC provider for interacting with the Ethereum network.
 * @returns The JSON-RPC provider.
 */
export const getRpcProvider = async (): Promise<providers.JsonRpcProvider> => {
    if (rpcProviderCache) return rpcProviderCache;

    const network = getEnvironmentVariable('InfuraNetwork', true);
    const provider = new WrappedInfuraProvider(network, {
        projectId: await getAWSSecret('InfuraProjectId', true),
        projectSecret: await getAWSSecret('InfuraProjectSecret', true)
    });

    rpcProviderCache = provider;
    return provider;
};

/**
 * Gets the current block number from the Ethereum network. Rate limited to avoid exceeding Infura limits.
 * @returns The current block number.
 */
export const getCurrentBlock = async (): Promise<number> => {
    const provider = await getRpcProvider();
    return InfuraLimiter.schedule({ weight: 100, expiration: 10000 }, () =>
        provider.getBlockNumber()
    );
};

interface QueryFilterChunkedOptions<
    TContract extends BaseContract,
    TFilter extends TypedEventFilter<TypedEvent>
> {
    contract: TContract;
    filter: TFilter;
    fromBlock: number;
    toBlock: number;
    /**
     * The number of blocks to include in each request when querying events.
     * @default 5000
     */
    chunkSize?: number;
    forEachResult?: (event: EventOf<TFilter>) => Promise<void>;
}

type EventOf<TFilter extends TypedEventFilter<TypedEvent>> =
    TFilter extends TypedEventFilter<infer TEvent> ? TEvent : never;

type FiltersForContract<TContract extends BaseContract> = {
    [K in keyof TContract['filters']]: ReturnType<TContract['filters'][K]> &
        TypedEventFilter<TypedEvent>;
}[keyof TContract['filters']];

/**
 * Queries the blockchain for events in chunks to avoid timeouts or exceeding rate limits.
 * Utilizes the InfuraLimiter to rate limit requests.
 * @returns The array of events matching the filter.
 */
export const queryFilterChunked = async <
    TContract extends BaseContract,
    TEventFilter extends FiltersForContract<TContract>
>(
    options: QueryFilterChunkedOptions<TContract, TEventFilter>
): Promise<Array<EventOf<TEventFilter>>> => {
    const {
        chunkSize = 5000,
        contract,
        filter,
        fromBlock,
        toBlock,
        forEachResult
    } = options;

    console.debug(
        `Querying events from block ${fromBlock} to ${toBlock} in chunks of ${chunkSize}`
    );

    const promises: Promise<EventOf<TEventFilter>[]>[] = [];
    const handlerPromises: Promise<void>[] = [];

    let currentStartBlock = fromBlock;
    let chunkNumber = 0;
    while (currentStartBlock <= toBlock) {
        const _startBlock = currentStartBlock;
        const currentEndBlock = Math.min(
            currentStartBlock + chunkSize - 1,
            toBlock
        );
        const _currentChunkNumber = chunkNumber;

        currentStartBlock = currentEndBlock + 1;
        chunkNumber++;

        // Query the event logs for the current block range
        promises.push(
            InfuraLimiter.schedule({ weight: 500 }, async () => {
                const events = await contract.queryFilter(
                    filter,
                    _startBlock,
                    currentEndBlock
                );

                console.debug(
                    `[Chunk ${_currentChunkNumber}] Found ${events.length} events from block ${_startBlock} to ${currentEndBlock}`
                );

                return events as Array<EventOf<TEventFilter>>;
            }).then((events) => {
                if (forEachResult)
                    handlerPromises.push(...events.map(forEachResult));
                return events;
            })
        );
    }

    const allEvents = await Promise.all(promises);
    await Promise.all(handlerPromises);

    return allEvents.flat();
};

export default {};
