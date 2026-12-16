# Authentication Patterns (Better Auth)

**Note**: The auth backend is fully configured and ready. You must build your own sign-in/sign-up pages using the exported functions from `~/server/auth/client`. The examples below show how to call these functions from your UI components.

**CLI**: Better Auth CLI commands now use the `auth` package (e.g. `bunx auth@latest check schema`). `BETTER_AUTH_SECRET` must be at least 32 characters.

## OAuth Sign-In (Google)

The Google provider is only registered when both `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set. Set both or neither: one without the other throws at startup, naming the missing variable. Gate any Google sign-in UI on `isGoogleEnabled` from `~/server/auth`.

`~/server/auth` is server-only: never import it from a client component, because it pulls in the database and the Better Auth server instance. Read the flag in a server component and pass it down as a prop:

```tsx
// app/sign-in/page.tsx (server component)
import { isGoogleEnabled } from '~/server/auth';
import { GoogleButton } from './google-button';

export default function Page() {
	return <GoogleButton googleEnabled={isGoogleEnabled} />;
}
```

```tsx
// app/sign-in/google-button.tsx (client component)
'use client';

import { signIn } from '~/server/auth/client';

export function GoogleButton({ googleEnabled }: { googleEnabled: boolean }) {
	return (
		<button
			disabled={!googleEnabled}
			onClick={() =>
				signIn.social(
					{ provider: 'google', callbackURL: '/' },
					{
						onRequest: () => {
							/* show loading */
						},
						onResponse: () => {
							/* hide loading */
						},
					}
				)
			}
			type='button'
		>
			Continue with Google
		</button>
	);
}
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
