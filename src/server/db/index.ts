import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

import { env } from '~/env';
import * as schema from './schema';

const globalForDb = globalThis as unknown as {
	conn: postgres.Sql | undefined;
};

// infer: false keeps timestamps UTC (all writers are JS Dates); raw SQL now() would store session-local wall clock — known limitation.
const conn =
	globalForDb.conn ??
	postgres(env.POSTGRES_URL, { prepare: false, infer: false });
if (env.NODE_ENV !== 'production') {
	globalForDb.conn = conn;
}

export const db = drizzle(conn, { schema });
export type db = typeof db;
