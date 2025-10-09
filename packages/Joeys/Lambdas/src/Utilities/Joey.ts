import { BigNumberish } from 'ethers';
import pLimit from 'p-limit';
import { Joey, JoeyIncubationManager } from '../Typechain/contracts/joey';
import {
    Joey__factory,
    JoeyIncubationManager__factory
} from '../Typechain/factories/contracts/joey';
import { getEnvironmentVariable } from './Environment';
import {
    getCurrentBlock,
    getRpcProvider,
    InfuraLimiter,
    queryFilterChunked
} from './Infura';
import {
    IncubatedEvent,
    UnincubatedEvent
} from '../Typechain/contracts/joey/JoeyIncubationManager';
import { TokenIncubation } from '../Models/TokenIncubation';

let incubatorCache: JoeyIncubationManager | null = null;
/**
 * Gets the Joey Incubator contract instance.
 * @returns The Joey Incubator contract instance.
 */
export const getIncubatorContract =
    async (): Promise<JoeyIncubationManager> => {
        if (incubatorCache) return incubatorCache;

        const incubatorAddress = getEnvironmentVariable(
            'JoeyIncubatorAddress',
            true
        );
        const rpcProvider = await getRpcProvider();

        console.log('Connecting to incubator contract at', incubatorAddress);
        incubatorCache = JoeyIncubationManager__factory.connect(
            incubatorAddress,
            rpcProvider
        );
        return incubatorCache;
    };

let joeyCache: Joey | null = null;
/**
 * Gets the Joey Token contract instance.
 * @returns The Joey Token contract instance.
 */
export const getTokenContract = async (): Promise<Joey> => {
    if (joeyCache) return joeyCache;

    const tokenAddress = getEnvironmentVariable('JoeyTokenAddress', true);
    const rpcProvider = await getRpcProvider();
    joeyCache = Joey__factory.connect(tokenAddress, rpcProvider);
    return joeyCache;
};

export const getIncubationEventsBetween = async (
    startBlock: number,
    endBlock: number,
    forEachResult?: (event: IncubatedEvent) => Promise<void>
): Promise<IncubatedEvent[]> => {
    const incubatorContract = await getIncubatorContract();

    console.debug(
        `Getting incubation events between blocks ${startBlock} and ${endBlock}`
    );
    const events = await queryFilterChunked({
        contract: incubatorContract,
        filter: incubatorContract.filters[
            'Incubated(uint256,address,uint256,uint256)'
        ](),
        fromBlock: startBlock,
        toBlock: endBlock,
        forEachResult
    });
    return events;
};

export const getUnincubatedEventsBetween = async (
    startBlock: number,
    endBlock: number,
    forEachResult?: (event: UnincubatedEvent) => Promise<void>
): Promise<UnincubatedEvent[]> => {
    const incubatorContract = await getIncubatorContract();

    console.debug(
        `Getting unincubation events between blocks ${startBlock} and ${endBlock}`
    );
    const events = await queryFilterChunked({
        contract: incubatorContract,
        filter: incubatorContract.filters[
            'Unincubated(uint256,address,uint256)'
        ](),
        fromBlock: startBlock,
        toBlock: endBlock,
        forEachResult
    });
    return events;
};

/**
 * Gets the token maturation date or false if not incubated. Rate limited to avoid exceeding Infura limits.
 * @param tokenId the id of the token
 * @returns The maturation date or false if not incubated.
 */
export const getMaturationTimestamp = async (
    tokenId: BigNumberish
): Promise<number | false> => {
    const incubatorContract = await getIncubatorContract();

    const maturityUnixTimestamp = await InfuraLimiter.schedule(
        { weight: 300, expiration: 10000 },
        async () => incubatorContract.getMaturityDate(tokenId)
    );

    if (maturityUnixTimestamp.isZero()) return false; // never incubated
    return maturityUnixTimestamp.toNumber();
};

/**
 * Gets the total supply of Joey tokens. Rate limited to avoid exceeding Infura limits.
 * @returns The total supply of Joey tokens.
 */
export const getJoeySupply = async (): Promise<number> => {
    const tokenContract = await getTokenContract();
    return InfuraLimiter.schedule(
        { weight: 300, expiration: 10000 },
        async () => (await tokenContract.totalSupply()).toNumber()
    );
};

interface ForEachIncubationOptions {
    skipIf?: (tokenId: number) => Promise<boolean>;
}

/**
 * Gets all incubation dates for tokens. Expensive operation, only run for initialization.
 * Applies the provided callback to each token's incubation date as it is retrieved.
 * @returns A mapping of token IDs to their incubation dates.
 */
export const foreachTokenIncubation = async (
    cb: (ti: TokenIncubation) => Promise<void>,
    options: ForEachIncubationOptions = {}
): Promise<Record<number, TokenIncubation>> => {
    const { skipIf = async () => false } = options;
    const tokenIncubations: Record<number, TokenIncubation> = {};
    const currentBlock = await getCurrentBlock(); // also rate limited
    console.log(`Current block: ${currentBlock}`);

    const totalSupply = await getJoeySupply();
    console.log(`Total supply: ${totalSupply}`);

    const limit = pLimit(200); // limit concurrency to reduce memory usage

    const promises = Array.from(new Array(totalSupply)).map(
        async (_, i) =>
            !(await skipIf(i)) &&
            limit(async () => {
                const maturesAtUnixSeconds = await getMaturationTimestamp(i); // already rate limited
                const tokenIncubation: TokenIncubation = {
                    tokenId: i,
                    maturesAtUnixSeconds,
                    blockNumber: currentBlock
                };

                tokenIncubations[i] = tokenIncubation;
                return cb(tokenIncubation);
            })
    );

    await Promise.all(promises);
    return tokenIncubations;
};
