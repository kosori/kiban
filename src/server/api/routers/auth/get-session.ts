import { publicProcedure } from '../../trpc';

/**
 * Retrieves current session and user information (public access).
 *
 * Business Rules:
 * - Public procedure - accessible without authentication
 * - Returns current session data and associated user
 * - Used for client-side session management
 *
 * @returns Object containing session and user data; both are `null` when the
 * request is unauthenticated.
 *
 * @example
 * ```tsx
 * const trpc = useTRPC();
 * const { data } = useQuery(trpc.auth.getSession.queryOptions());
 * ```
 */
export const getSession = publicProcedure.query(({ ctx }) => ({
	session: ctx.session,
	user: ctx.user,
}));
