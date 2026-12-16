import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { nextCookies } from 'better-auth/next-js';

import { env } from '~/env';
import { getBaseUrl } from '~/lib/get-base-url';
import { db } from '~/server/db';
import {
	getGoogleConfigError,
	getGoogleSocialProvider,
	isGoogleConfigured,
} from './google';

const googleCredentials = {
	clientId: env.GOOGLE_CLIENT_ID,
	clientSecret: env.GOOGLE_CLIENT_SECRET,
};

const googleConfigError = getGoogleConfigError(googleCredentials);

if (googleConfigError) {
	throw new Error(googleConfigError);
}

/**
 * Whether Google sign-in is configured. Gate any Google sign-in UI on this.
 * Server-only: read it in a server component and pass it down as a prop.
 */
export const isGoogleEnabled = isGoogleConfigured(googleCredentials);

const socialProviders = getGoogleSocialProvider(googleCredentials);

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
