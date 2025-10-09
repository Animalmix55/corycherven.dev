import { BigNumberish } from 'ethers';
import { Joey, JoeyIncubationManager } from '../Typechain/contracts/joey';
import {
    Joey__factory,
    JoeyIncubationManager__factory
} from '../Typechain/factories/contracts/joey';
import { getEnvironmentVariable } from './Environment';
import { getCurrentBlock, getRpcProvider, InfuraLimiter } from './Infura';
import {
    IncubatedEvent,
    UnincubatedEvent
} from '../Typechain/contracts/joey/JoeyIncubationManager';
import { TokenIncubation } from '../Models/TokenIncubation';

/**
 * Gets the Joey Incubator contract instance.
 * @returns The Joey Incubator contract instance.
 */
export const getIncubatorContract =
    async (): Promise<JoeyIncubationManager> => {
        const incubatorAddress = getEnvironmentVariable(
            'JoeyIncubatorAddress',
            true
        );
        const rpcProvider = await getRpcProvider();
        const factory = JoeyIncubationManager__factory.connect(
            incubatorAddress,
            rpcProvider
        );
        return factory.attach(incubatorAddress);
    };

/**
 * Gets the Joey Token contract instance.
 * @returns The Joey Token contract instance.
 */
export const getTokenContract = async (): Promise<Joey> => {
    const tokenAddress = getEnvironmentVariable('JoeyTokenAddress', true);
    const rpcProvider = await getRpcProvider();
    const factory = Joey__factory.connect(tokenAddress, rpcProvider);
    return factory.attach(tokenAddress);
};

export const getIncubationEventsSince = async (
    sinceBlock: number
): Promise<IncubatedEvent[]> => {
    const incubatorContract = await getIncubatorContract();
    const events = await incubatorContract.queryFilter(
        incubatorContract.filters[
            'Incubated(uint256,address,uint256,uint256)'
        ](),
        sinceBlock
    );
    return events;
};

export const getUnincubatedEventsSince = async (
    sinceBlock: number
): Promise<UnincubatedEvent[]> => {
    const incubatorContract = await getIncubatorContract();
    const events = await incubatorContract.queryFilter(
        incubatorContract.filters['Unincubated(uint256,address,uint256)'](),
        sinceBlock
    );
    return events;
};

/**
 * Gets the token maturation date or false if not incubated.
 * @param tokenId the id of the token
 * @returns The maturation date or false if not incubated.
 */
export const getMaturationTimestamp = async (
    tokenId: BigNumberish
): Promise<number | false> => {
    const incubatorContract = await getIncubatorContract();
    const maturityUnixTimestamp = await InfuraLimiter.schedule(
        { weight: 300 },
        async () => incubatorContract.getMaturityDate(tokenId)
    );

    if (maturityUnixTimestamp.isZero()) return false; // never incubated
    return maturityUnixTimestamp.toNumber();
};

/**
 * Gets the total supply of Joey tokens.
 * @returns The total supply of Joey tokens.
 */
export const getJoeySupply = async (): Promise<number> => {
    const tokenContract = await getTokenContract();
    return InfuraLimiter.schedule({ weight: 300 }, async () =>
        (await tokenContract.totalSupply()).toNumber()
    );
};

/**
 * Gets all incubation dates for tokens. Expensive operation, only run for initialization.
 * Applies the provided callback to each token's incubation date as it is retrieved.
 * @returns A mapping of token IDs to their incubation dates.
 */
export const foreachTokenIncubation = async (
    cb: (ti: TokenIncubation) => Promise<void>
): Promise<Record<number, TokenIncubation>> => {
    const totalSupply = await getJoeySupply();

    const tokenIncubations: Record<number, TokenIncubation> = {};
    const currentBlock = await getCurrentBlock();

    const promises = Array.from(new Array(totalSupply)).map(async (_, i) => {
        const tokenIncubation = await InfuraLimiter.schedule(
            { weight: 300 },
            async () => {
                const maturesAtUnixSeconds = await getMaturationTimestamp(i);
                const tokenIncubation: TokenIncubation = {
                    tokenId: i,
                    maturesAtUnixSeconds,
                    blockNumber: currentBlock
                };

                tokenIncubations[i] = tokenIncubation;
                return tokenIncubation;
            }
        );

        return cb(tokenIncubation);
    });

    await Promise.all(promises);
    return tokenIncubations;
};
