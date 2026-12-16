import type { BetterAuthOptions } from 'better-auth';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { nextCookies } from 'better-auth/next-js';

import { env } from '~/env';
import { getBaseUrl } from '~/lib/get-base-url';
import { db } from '~/server/db';

const googleClientId = env.GOOGLE_CLIENT_ID;
const googleClientSecret = env.GOOGLE_CLIENT_SECRET;

if (Boolean(googleClientId) !== Boolean(googleClientSecret)) {
	throw new Error(
		'Incomplete Google OAuth configuration: GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET must both be set, or both left empty.'
	);
}

/**
 * Whether Google sign-in is configured. Gate any Google sign-in UI on this.
 */
export const isGoogleEnabled = Boolean(googleClientId && googleClientSecret);

/**
 * Builds the Better Auth social provider config. Google is registered only when
 * both Google credentials are present.
 */
const getSocialProviders = (): BetterAuthOptions['socialProviders'] => {
	if (!(googleClientId && googleClientSecret)) {
		return undefined;
	}

	return {
		google: {
			accessType: 'offline',
			clientId: googleClientId,
			clientSecret: googleClientSecret,
			prompt: 'select_account consent',
		},
	};
};

const socialProviders = getSocialProviders();

export const auth = betterAuth({
	appName: 'Kiban',
	baseURL: getBaseUrl(),
	// Portless and the Cloudflare dev tunnel both serve the app; local ports vary per run.
	trustedOrigins:
		env.NODE_ENV === 'development'
			? [
					'http://localhost:*',
					'http://127.0.0.1:*',
					'https://*.localhost',
					'https://*.localhost:*',
					'https://kiban.ccdx.dev',
				]
			: [],

	database: drizzleAdapter(db, {
		provider: 'pg',
	}),

	emailAndPassword: {
		enabled: true,
		minPasswordLength: 8,
	},
	plugins: [nextCookies()],

	...(socialProviders ? { socialProviders } : {}),
});
