import {
    SecretsManagerClient,
    GetSecretValueCommand
} from '@aws-sdk/client-secrets-manager';

/**
 * The structure of the AWS Secrets used by the JoeyPullLambda
 */
export interface AWSSecrets {
    /**
     * The Infura Project Secret (API Key)
     */
    InfuraProjectSecret: string;

    /**
     * The Infura Project ID
     */
    InfuraProjectId: string;
}

const smClient = new SecretsManagerClient({});

/**
 * Gets the secret with the given ID
 * @param secretId The ID of the secret to retrieve
 * @returns The secret value, or undefined if not found
 */
export const getJsonSecret = <TSecret>(secretId: string): Promise<TSecret> => {
    const command = new GetSecretValueCommand({ SecretId: secretId });

    return smClient.send(command).then((response) => {
        if (response.SecretString) {
            return JSON.parse(response.SecretString) as TSecret;
        }

        throw new Error(`Secret not found: ${secretId}`);
    });
};

let cachedSecrets: AWSSecrets | undefined;
/**
 * Gets the AWS secrets used by the JoeyPullLambda
 * @returns The AWS secrets used by the JoeyPullLambda
 */
export const getAWSSecrets = async (): Promise<AWSSecrets> => {
    if (cachedSecrets) return cachedSecrets;

    const secretArn = process.env.SecretArn;
    if (!secretArn) throw new Error('Missing SecretArn environment variable');

    cachedSecrets = await getJsonSecret<AWSSecrets>(secretArn);
    return cachedSecrets;
};

export function getAWSSecret<TKey extends keyof AWSSecrets>(
    key: TKey,
    required?: false
): Promise<AWSSecrets[TKey] | undefined>;
export function getAWSSecret<TKey extends keyof AWSSecrets>(
    key: TKey,
    required: true
): Promise<AWSSecrets[TKey]>;
export async function getAWSSecret(
    key: keyof AWSSecrets,
    required: boolean = true
): Promise<string> {
    const secrets = await getAWSSecrets();
    const value = secrets[key];
    if (required && !value) throw new Error(`Missing secret key: ${key}`);
    return value;
}
