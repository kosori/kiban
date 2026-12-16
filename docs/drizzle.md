# Drizzle ORM Patterns

**Note**: These patterns reference the auth schema tables. For domain-specific tables, follow the same patterns.

## Primary Key Patterns

- Text id (used by the auth tables): `text('id').primaryKey()`
- Auto-incrementing integer: `integer('id').primaryKey().generatedByDefaultAsIdentity()`
- UUID: `uuid('id').primaryKey().defaultRandom()`

## Type Inference

```typescript
export type User = typeof user.$inferSelect;
export type NewUser = typeof user.$inferInsert;
```

## Foreign Key References

- Cascade delete: `{ onDelete: 'cascade' }`
- Set null: `{ onDelete: 'set null' }`

```typescript
// src/server/db/schema/auth.ts
userId: text('user_id')
	.notNull()
	.references(() => user.id, { onDelete: 'cascade' }),
```

## Timestamp Defaults

```typescript
createdAt: timestamp('created_at')
	.$defaultFn(() => new Date())
	.notNull(),
updatedAt: timestamp('updated_at')
	.$defaultFn(() => new Date())
	.notNull(),
```

## Insert with Returning

```typescript
const [newUser] = await ctx.db.insert(user).values({ name, email }).returning();
```

## Update with Partial Sets

```typescript
await db.update(user).set({ ...(name && { name }), ...(email && { email }) }).where(eq(user.id, id));
```

## Reference Patterns

Not used in this codebase yet — patterns to reach for when a domain needs them.

### Soft Delete

- Schema: `deletedAt: timestamp('deleted_at')`
- Query filter: `isNull(table.deletedAt)`
- Delete: `.set({ deletedAt: new Date() })`

### Index Creation

```typescript
export const user = createTable('user', { /* fields */ }, (table) => [
	index('idx_user_name').on(table.name),
]);
```

### Many-to-Many Junction Tables

```typescript
export const teamMember = createTable('team_member', {
	teamId: text('team_id').notNull().references(() => team.id, { onDelete: 'cascade' }),
	userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
}, (t) => [primaryKey({ columns: [t.teamId, t.userId] })]);
```

## Migrations

### Workflow

1. Edit the schema in `src/server/db/schema/`.
2. Generate a migration named after the change: `bun db:generate --name <description>`.
3. Review the generated SQL in `drizzle/`.
4. Commit `drizzle/` including `drizzle/meta/`. Snapshots are what future diffs are computed against.
5. Apply pending migrations: `bun db:migrate`.

Snapshots in `drizzle/meta/` must be committed and never regenerated after commit. Regenerating an already committed migration rewrites the journal `when` value and invalidates the bookkeeping rows recorded in the database.

### Environment loading

drizzle-kit bundles dotenv, which always loads `.env` whichever way the CLI starts: `bun run db:*`, `bunx --bun drizzle-kit`, or a bare `drizzle-kit`. Two forms additionally load `.env.local` and let it win over `.env`: `bun node_modules/.bin/drizzle-kit` and `bun node_modules/drizzle-kit/bin.cjs`. Never use those two against a shared or production database: `vercel env pull` writes `.env.local`, so a pulled `POSTGRES_URL` would silently take over.

### Drift gate

CI fails when the schema and the committed migrations disagree, untracked migration files included:

```bash
bun db:generate && test -z "$(git status --porcelain -- drizzle)"
```

`bun db:check` only validates journal/snapshot consistency. It does not detect drift between the schema and the migrations.

### Applying migrations

`bun db:migrate` prints no error of its own: the raw CLI stays silent and `bun run` only appends `error: script "db:migrate" exited with code 1`. Check the exit code, not the output.

A pending batch runs as one transaction for the whole batch. There is no partial state and an interrupted batch cannot be resumed midway.

`bun db:push` is for local throwaway databases only and records no history. Never point it at a shared, staging, or production database.

`bun db:studio` only receives the dialect, schema and casing from the config, so `tablesFilter` does not apply there: Studio lists every table, including `drizzle.__drizzle_migrations`.

### Adopting migrations on a push-created database

A database created with `db:push` has the schema but no migration history, so `bun db:migrate` fails against it. Bootstrap the history once, after confirming the database matches the baseline (or after dropping and recreating it locally):

Prerequisites: `jq`, `shasum` (stock macOS) or `sha256sum` (Linux), and `docker exec` access to the database container. With the local setup the container is `<database>-postgres` and the superuser is `postgres`, so a `kiban` database means `kiban-postgres` and `-d kiban`.

1. Run `bun db:migrate` once. It creates the `drizzle` bookkeeping schema and table, then fails on the tables that already exist.
2. Insert the baseline marker:

   ```bash
   HASH=$(shasum -a 256 drizzle/0000_baseline.sql | cut -d' ' -f1) # sha256sum on Linux
   WHEN=$(jq '.entries[0].when' drizzle/meta/_journal.json)
   docker exec -i kiban-postgres psql -U postgres -d kiban -c \
     "INSERT INTO drizzle.__drizzle_migrations (hash, created_at) VALUES ('$HASH', $WHEN);"
   ```

3. Run `bun db:migrate` again. It must exit 0.
