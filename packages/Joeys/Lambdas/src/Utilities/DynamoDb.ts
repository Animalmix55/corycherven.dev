import { UpdateCommand, DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import {
    DynamoDBClient,
    QueryCommand,
    ScanCommand
} from '@aws-sdk/client-dynamodb';
import pLimit from 'p-limit';
import { getEnvironmentVariable } from './Environment';
import {
    TokenIncubation,
    TokenIncubationFields
} from '../Models/TokenIncubation';

const dynamoDB = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const limit = pLimit(50);

export const hasIncubationRecord = async (
    tokenId: number
): Promise<boolean> => {
    const incubationTable = getEnvironmentVariable(
        'TokenIncubationTable',
        true
    );

    const command = new QueryCommand({
        TableName: incubationTable,
        KeyConditionExpression: `${TokenIncubationFields.tokenId} = :tokenId`,
        ExpressionAttributeValues: {
            ':tokenId': { N: tokenId.toString() }
        }
    });

    const res = await limit(() => dynamoDB.send(command));
    return !!(res && res.Items && res.Items.length);
};

/**
 * Upserts the token incubation information in the DynamoDB table.
 * Will not overwrite changes in future blocks.
 * @param tokenId The ID of the token.
 * @param incubationDate The incubation date of the token.
 * @param updateBlockNumber The block number when the incubation was updated.
 * @returns True if the item was created or updated, false otherwise.
 */
export const applyTokenIncubation = async (
    tokenIncubation: TokenIncubation
): Promise<boolean> => {
    const {
        tokenId,
        maturesAtUnixSeconds,
        blockNumber: updateBlockNumber
    } = tokenIncubation;

    const incubationTable = getEnvironmentVariable(
        'TokenIncubationTable',
        true
    );

    const command = new UpdateCommand({
        TableName: incubationTable,
        Key: {
            [TokenIncubationFields.tokenId]: tokenId
        },
        UpdateExpression: `SET ${TokenIncubationFields.maturesAtUnixSeconds} = :maturesAtUnixSeconds, ${TokenIncubationFields.blockNumber} = :updateBlockNumber`,
        // only update if the current date is less than the new maturation date
        ConditionExpression: `attribute_not_exists(${TokenIncubationFields.blockNumber}) OR (${TokenIncubationFields.blockNumber} < :updateBlockNumber)`,
        ExpressionAttributeValues: {
            ':maturesAtUnixSeconds': maturesAtUnixSeconds,
            ':updateBlockNumber': updateBlockNumber
        },
        ReturnValues: 'UPDATED_NEW'
    });

    const res = await limit(() => dynamoDB.send(command));

    // return true if the item was created or updated
    return !!(res && res.Attributes);
};

/**
 * Gets the total number of token incubation records.
 * @returns The total number of token incubation records.
 */
export const getTokenIncubationRowCount = async (): Promise<number> => {
    const incubationTable = getEnvironmentVariable(
        'TokenIncubationTable',
        true
    );

    const command = new ScanCommand({
        TableName: incubationTable
    });

    const res = await limit(() => dynamoDB.send(command));
    return res.Count || 0;
};
