export const TokenIncubationFields = {
    tokenId: 'tokenId',
    maturesAtUnixSeconds: 'maturesAtUnixSeconds',
    blockNumber: 'blockNumber'
} as const;

export interface TokenIncubation {
    [TokenIncubationFields.tokenId]: number;
    [TokenIncubationFields.maturesAtUnixSeconds]: number | false;
    [TokenIncubationFields.blockNumber]: number;
}
