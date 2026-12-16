import type { Config } from 'drizzle-kit';

/** Reads a required environment variable, failing fast with a clear message. */
const requireEnv = (name: string): string => {
	const value = process.env[name];
	if (!value) {
		throw new Error(`Missing environment variable: ${name}`);
	}
	return value;
};

/** Rewrites a Supabase transaction-pooler URL (6543) to the direct port so migrations can run DDL. */
const directUrl = (): string => {
	const url = new URL(requireEnv('POSTGRES_URL'));
	if (url.port === '6543') {
		url.port = '5432';
	}
	return url.toString();
};

export default {
	dbCredentials: {
		get url() {
			return directUrl();
		},
	},
	dialect: 'postgresql',
	out: './drizzle',
	schema: './src/server/db/schema',
	tablesFilter: ['kiban_*'],
} satisfies Config;
