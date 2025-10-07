import {
    SecretsManagerClient,
    GetSecretValueCommand
} from '@aws-sdk/client-secrets-manager';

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
