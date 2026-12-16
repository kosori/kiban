import type { BetterAuthOptions } from 'better-auth';

export type GoogleCredentials = {
	clientId?: string;
	clientSecret?: string;
};

/**
 * Whether both Google OAuth credentials are present. Google sign-in is only
 * available when the pair is configured.
 *
 * @param creds - Google client id and secret read from the environment
 * @returns `true` when both credentials are set
 */
export const isGoogleConfigured = (creds: GoogleCredentials): boolean =>
	Boolean(creds.clientId && creds.clientSecret);

/**
 * Builds the fail-fast error message for a half-configured Google provider.
 *
 * @param creds - Google client id and secret read from the environment
 * @returns An error message naming the missing variable, or `undefined` when the
 * pair is either fully set or fully unset
 */
export const getGoogleConfigError = (
	creds: GoogleCredentials
): string | undefined => {
	if (creds.clientId && creds.clientSecret) {
		return undefined;
	}

	if (creds.clientId) {
		return 'GOOGLE_CLIENT_ID is set but GOOGLE_CLIENT_SECRET is empty; set both or neither.';
	}

	if (creds.clientSecret) {
		return 'GOOGLE_CLIENT_SECRET is set but GOOGLE_CLIENT_ID is empty; set both or neither.';
	}

	return undefined;
};

/**
 * Builds the Better Auth social provider config. Google is registered only when
 * both Google credentials are present.
 *
 * @param creds - Google client id and secret read from the environment
 * @returns The `socialProviders` option, or `undefined` when Google is not configured
 */
export const getGoogleSocialProvider = (
	creds: GoogleCredentials
): BetterAuthOptions['socialProviders'] | undefined => {
	const { clientId, clientSecret } = creds;

	if (!(clientId && clientSecret)) {
		return undefined;
	}

	return {
		google: {
			accessType: 'offline',
			clientId,
			clientSecret,
			prompt: 'select_account consent',
		},
	};
};
