import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { nextCookies } from 'better-auth/next-js';

import { env } from '~/env';
import { getBaseUrl } from '~/lib/get-base-url';
import { db } from '~/server/db';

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

	socialProviders: {
		google: {
			accessType: 'offline',
			clientId: env.GOOGLE_CLIENT_ID,
			clientSecret: env.GOOGLE_CLIENT_SECRET,
			prompt: 'select_account consent',
		},
	},
});
