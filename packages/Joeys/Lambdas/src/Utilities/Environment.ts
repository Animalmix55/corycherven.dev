export interface EnvironmentVariables {
    SecretArn: string;
    /**
     * The network to connect to (e.g. polygon-mainnet)
     */
    InfuraNetwork: string;
    /**
     * The address of the Joey Incubator contract
     */
    JoeyIncubatorAddress: string;
    /**
     * The address of the Joey Token contract
     */
    JoeyTokenAddress: string;
    /**
     * The name of the DynamoDB table for token incubation
     */
    TokenIncubationTable: string;
    /**
     * The amount of blocks to look back for events each run
     */
    BlockLookback: `${number}`;
    /**
     * The referrer to use with Infura requests
     */
    InfuraReferrer: string;
}

/**
 * Gets an environment variable by key.
 * @param key The key of the environment variable to retrieve
 * @param required Whether the environment variable is required
 * @returns The value of the environment variable, or undefined if not found
 */
export const getEnvironmentVariable = <
    T extends keyof EnvironmentVariables,
    TRequired extends boolean
>(
    key: T,
    required: TRequired = true as TRequired
): TRequired extends true
    ? EnvironmentVariables[T]
    : EnvironmentVariables[T] | undefined => {
    const value = process.env[key] as EnvironmentVariables[T];
    if (required && !value) {
        throw new Error(`Missing required environment variable: ${key}`);
    }
    return value;
};
