import 'source-map-support/register';
import type { ScheduledEvent, Context } from 'aws-lambda';
import { getTokenIncubationRowCount } from '../Utilities/DynamoDb';
import {
    foreachTokenIncubation,
    getIncubationEventsBetween,
    getJoeySupply,
    getUnincubatedEventsBetween
} from '../Utilities/Joey';
import * as DynamoDb from '../Utilities/DynamoDb';
import { getEnvironmentVariable } from '../Utilities/Environment';
import { getCurrentBlock } from '../Utilities/Infura';
import {
    TokenIncubation,
    TokenIncubationFields
} from '../Models/TokenIncubation';

const isInitialized = async (): Promise<boolean> => {
    // ensure joey supply = number of records in dynamodb
    const incubationRows = await getTokenIncubationRowCount();
    const joeySupply = await getJoeySupply();

    const isInitialized = joeySupply === incubationRows;
    if (!isInitialized)
        console.info(
            `Joey supply (${joeySupply}) does not match incubation rows (${incubationRows})`
        );
    else
        console.info(
            `Joey supply (${joeySupply}) matches incubation rows (${incubationRows})`
        );

    return joeySupply === incubationRows;
};

/**
 * Lambda function handler
 */
export const handler = async (
    _: ScheduledEvent,
    __: Context
): Promise<void> => {
    const _isInitialized = await isInitialized();

    if (!_isInitialized) {
        console.info('Initializing...');

        await foreachTokenIncubation(
            async (tokenIncubation) => {
                const { tokenId, maturesAtUnixSeconds } = tokenIncubation;

                // Process each token's incubation data
                console.info(
                    `[Init] Token ID: ${tokenId}, Maturation Date: ${maturesAtUnixSeconds === false ? 'Never' : new Date(maturesAtUnixSeconds * 1000).toISOString()}`
                );

                // save to DynamoDB
                const wroteChange =
                    await DynamoDb.applyTokenIncubation(tokenIncubation);

                console.debug(
                    `[Init] Write completed, token ID ${tokenId}, upserted: ${wroteChange}`
                );
            },
            {
                skipIf: (tId) => DynamoDb.hasIncubationRecord(tId)
            }
        );

        return;
    }

    // otherwise, pull all events since last run
    const blockLookback = Number(getEnvironmentVariable('BlockLookback', true));

    // Pull events from the last run
    console.info(`Pulling events in the last ${blockLookback} blocks`);
    const currentBlockNumber = await getCurrentBlock();
    const startBlockNumber = currentBlockNumber - blockLookback;

    const incubationEvents = await getIncubationEventsBetween(
        startBlockNumber,
        currentBlockNumber
    );
    const unincubationEvents = await getUnincubatedEventsBetween(
        startBlockNumber,
        currentBlockNumber
    );

    // Process events
    console.info(`Found ${incubationEvents.length} incubation events`);
    console.info(`Found ${unincubationEvents.length} unincubation events`);

    const incubationsToApply: Record<number, TokenIncubation> = {};
    incubationEvents.forEach((event) => {
        const tokenId = event.args.tokenId.toNumber();
        const maturesAtUnixSeconds = event.args.maturesAt.toNumber();

        incubationsToApply[tokenId] = {
            tokenId,
            maturesAtUnixSeconds,
            blockNumber: currentBlockNumber
        };
    });

    // remove any unincubated tokens from the list
    unincubationEvents.forEach((event) => {
        const tokenId = event.args.tokenId.toNumber();

        const incubationRecord = incubationsToApply[tokenId];
        if (
            incubationRecord[TokenIncubationFields.blockNumber] <=
            event.blockNumber
        ) {
            // if the incubation record is older than the unincubation event, remove it
            delete incubationsToApply[tokenId];
        }
    });

    console.info(
        `Applying ${Object.keys(incubationsToApply).length} token incubations to DynamoDB`
    );

    // apply the remaining incubations
    await Promise.all(
        Object.values(incubationsToApply).map((tokenIncubation) =>
            DynamoDb.applyTokenIncubation(tokenIncubation)
        )
    );
};

export default {};
