# Authentication Patterns (Better Auth)

**Note**: The auth backend is fully configured and ready. You must build your own sign-in/sign-up pages using the exported functions from `~/server/auth/client`. The examples below show how to call these functions from your UI components.

**CLI**: Better Auth CLI commands now use the `auth` package (e.g. `bunx auth@latest check schema`). `BETTER_AUTH_SECRET` must be at least 32 characters.

## OAuth Sign-In (Google)

The Google provider is only registered when both `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set. Set both or neither: one without the other throws at startup. Gate any Google sign-in UI on `isGoogleEnabled` from `~/server/auth`.

```typescript
import { isGoogleEnabled } from '~/server/auth';

isGoogleEnabled && signIn.social(
	{ provider: 'google', callbackURL: '/' },
	{ onRequest: () => { /* show loading */ }, onResponse: () => { /* hide loading */ } }
);
```

## Email/Password Sign-In

```typescript
await signIn.email(
	{ email, password, callbackURL: '/' },
	{ onError: (error) => { /* handle */ } }
);
```

## Sign-Out

```typescript
signOut({ fetchOptions: { onSuccess: () => router.push('/') } });
```

## Session in tRPC Procedures

Use `publicProcedure` with `ctx.session` and `ctx.user`. Both are `null` when the request is unauthenticated.

```typescript
export const getSession = publicProcedure.query(({ ctx }) => ({ session: ctx.session, user: ctx.user }));
```
